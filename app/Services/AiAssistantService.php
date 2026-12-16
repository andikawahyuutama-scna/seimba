<?php

namespace App\Services;

use App\Enums\ChallengeStatus;
use App\Enums\MoodType;
use App\Enums\RecommendationStatus;
use App\Enums\TaskStatus;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\DailyCheckIn;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class AiAssistantService
{
    private const DEFAULT_TITLE = 'Percakapan baru';

    private const MAX_HISTORY_MESSAGES = 10;

    private const MAX_REPLY_LENGTH = 4000;

    public function __construct(
        private readonly PrivacyService $privacy,
        private readonly PointsService $points,
        private readonly PersonalInsightService $insights,
    ) {}

    /**
     * @return list<array<string, mixed>>
     */
    public function conversationsFor(User $user): array
    {
        $conversations = $user->aiConversations()
            ->withCount('messages')
            ->with(['messages' => fn ($query) => $query->latest('id')->limit(1)])
            ->latest('updated_at')
            ->latest('id')
            ->limit(20)
            ->get()
            ->map(fn (AiConversation $conversation): array => $this->summary($conversation))
            ->all();

        return array_values($conversations);
    }

    public function createConversation(User $user, ?string $title = null): AiConversation
    {
        $title = is_string($title) ? trim($title) : '';

        return DB::transaction(function () use ($user, $title): AiConversation {
            $conversation = $user->aiConversations()->create([
                'title' => $title !== ''
                    ? Str::limit($title, 120, '')
                    : self::DEFAULT_TITLE,
            ]);

            return $conversation->loadCount('messages');
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function conversationPayload(AiConversation $conversation): array
    {
        $conversation->load(['messages' => fn ($query) => $query->orderBy('id')]);

        return [
            'id' => $conversation->id,
            'title' => $conversation->title ?? self::DEFAULT_TITLE,
            'messageCount' => $conversation->messages->count(),
            'lastMessageAt' => $conversation->updated_at?->toIso8601String(),
            'messages' => $conversation->messages
                ->map(fn (AiMessage $message): array => $this->messagePayload($message))
                ->values()
                ->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function summary(AiConversation $conversation): array
    {
        $lastMessage = $conversation->relationLoaded('messages')
            ? $conversation->messages->first()
            : $conversation->messages()->latest('id')->first();

        return [
            'id' => $conversation->id,
            'title' => $conversation->title ?? self::DEFAULT_TITLE,
            'messageCount' => (int) ($conversation->messages_count
                ?? $conversation->messages()->count()),
            'lastMessage' => $lastMessage !== null
                ? Str::limit($lastMessage->content, 80, '')
                : null,
            'lastMessageAt' => $conversation->updated_at?->toIso8601String(),
            'createdAt' => $conversation->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array{
     *     conversation: array<string, mixed>,
     *     userMessage: array<string, mixed>,
     *     assistantMessage: array<string, mixed>,
     *     fallback: bool
     * }
     */
    public function sendMessage(
        User $user,
        AiConversation $conversation,
        string $message,
    ): array {
        $content = trim($message);
        $maxLength = max(1, (int) config('services.ai.max_message_length', 1200));

        if ($content === '') {
            throw ValidationException::withMessages([
                'message' => 'Pesan tidak boleh kosong.',
            ]);
        }

        if (mb_strlen($content) > $maxLength) {
            throw ValidationException::withMessages([
                'message' => 'Pesan terlalu panjang. Maksimal '.$maxLength.' karakter.',
            ]);
        }

        $userMessage = DB::transaction(function () use ($conversation, $content): AiMessage {
            $locked = AiConversation::query()
                ->whereKey($conversation->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $message = $locked->messages()->create([
                'role' => 'user',
                'content' => $content,
            ]);

            if (! $locked->title || $locked->title === self::DEFAULT_TITLE) {
                $locked->title = Str::limit($content, 60, '');
            }

            $locked->save();

            return $message;
        });

        $history = $conversation->messages()
            ->where('id', '<', $userMessage->id)
            ->latest('id')
            ->limit(self::MAX_HISTORY_MESSAGES)
            ->get()
            ->reverse()
            ->values();

        $reply = $this->generateReply($user, $conversation, $history, $content);

        $assistantMessage = DB::transaction(function () use ($conversation, $reply): AiMessage {
            $message = $conversation->messages()->create([
                'role' => 'assistant',
                'content' => $reply['content'],
                'metadata' => [
                    'fallback' => $reply['fallback'],
                    'provider' => $reply['provider'],
                ],
            ]);

            $conversation->touch();

            return $message;
        });

        return [
            'conversation' => $this->summary($conversation->refresh()->loadCount('messages')),
            'userMessage' => $this->messagePayload($userMessage),
            'assistantMessage' => $this->messagePayload($assistantMessage),
            'fallback' => $reply['fallback'],
        ];
    }

    public function deleteConversation(AiConversation $conversation): void
    {
        DB::transaction(fn () => $conversation->delete());
    }

    /**
     * @param  Collection<int, AiMessage>  $history
     * @return array{content: string, fallback: bool, provider: string}
     */
    private function generateReply(
        User $user,
        AiConversation $conversation,
        Collection $history,
        string $message,
    ): array {
        $apiKey = config('services.ai.api_key');
        $model = trim((string) config('services.ai.model', ''));

        if (! is_string($apiKey) || trim($apiKey) === '' || $model === '') {
            return $this->fallback('not_configured');
        }

        $timeout = max(1, (int) config('services.ai.timeout_seconds', 12));
        $retries = max(0, min(3, (int) config('services.ai.retries', 2)));
        $provider = $this->providerName();

        try {
            $response = Http::withToken($apiKey)
                ->acceptJson()
                ->timeout($timeout)
                ->retry($retries, 150, throw: false)
                ->post(
                    $this->chatCompletionsUrl(),
                    $this->providerPayload($user, $history, $message, $model),
                );

            if ($response->failed()) {
                Log::warning('AI provider returned an error response.', [
                    'conversation_id' => $conversation->id,
                    'status' => $response->status(),
                ]);

                return $this->fallback('provider_error');
            }

            $content = data_get($response->json(), 'choices.0.message.content');

            if (! is_string($content) || trim($content) === '') {
                Log::warning('AI provider returned an empty response.', [
                    'conversation_id' => $conversation->id,
                ]);

                return $this->fallback('empty_response');
            }

            return [
                'content' => Str::limit(trim($content), self::MAX_REPLY_LENGTH, ''),
                'fallback' => false,
                'provider' => $provider,
            ];
        } catch (Throwable $exception) {
            Log::warning('AI provider request failed.', [
                'conversation_id' => $conversation->id,
                'exception' => $exception::class,
            ]);

            return $this->fallback('provider_exception');
        }
    }

    /**
     * OpenAI-compatible providers share the same chat-completions path.
     * Accept both a base URL and a full endpoint URL without duplicating the
     * suffix.
     */
    private function chatCompletionsUrl(): string
    {
        $baseUrl = trim((string) config('services.ai.base_url', ''));

        if ($baseUrl === '') {
            $baseUrl = $this->providerName() === 'gemini'
                ? 'https://generativelanguage.googleapis.com/v1beta/openai'
                : 'https://api.openai.com/v1';
        }

        $baseUrl = rtrim($baseUrl, '/');

        return str_ends_with($baseUrl, '/chat/completions')
            ? $baseUrl
            : $baseUrl.'/chat/completions';
    }

    private function providerName(): string
    {
        $provider = config('services.ai.provider', 'openai');

        return is_string($provider) && trim($provider) !== ''
            ? strtolower(trim($provider))
            : 'openai';
    }

    /**
     * @param  Collection<int, AiMessage>  $history
     * @return array<string, mixed>
     */
    private function providerPayload(
        User $user,
        Collection $history,
        string $message,
        string $model,
    ): array {
        $historyMessages = $history
            ->map(fn (AiMessage $item): array => [
                'role' => $item->role === 'assistant' ? 'assistant' : 'user',
                'content' => Str::limit($item->content, 1200, ''),
            ])
            ->values()
            ->all();

        return [
            'model' => $model,
            'temperature' => 0.4,
            'max_tokens' => 500,
            'messages' => [
                [
                    'role' => 'system',
                    'content' => $this->systemPrompt($user),
                ],
                ...$historyMessages,
                [
                    'role' => 'user',
                    'content' => $message,
                ],
            ],
        ];
    }

    private function systemPrompt(User $user): string
    {
        $context = $this->contextText($user);

        return <<<PROMPT
Kamu adalah Seimba AI, asisten kebiasaan digital di aplikasi SEIMBA.
Gunakan bahasa Indonesia yang hangat, ringkas, dan praktis. Bantu pengguna melakukan refleksi mood/energi, mengelola tugas, memahami rekomendasi, memahami screen time, dan memilih kebiasaan digital yang sehat.

Data pengguna yang diizinkan untuk konteks jawaban ini:
{$context}

Aturan wajib:
1. Jangan memberikan diagnosis medis atau psikologis.
2. Jangan mengklaim menggantikan dokter, psikolog, atau profesional kesehatan lain.
3. Jangan mengarang angka, riwayat, atau kondisi yang tidak ada pada data konteks di atas.
4. Jika data tidak tersedia atau izin belum diberikan, katakan bahwa jawaban belum memakai data pribadi pengguna.
5. Jangan meminta atau mengungkap data sensitif seperti email, kata sandi, nomor identitas, atau isi pesan pribadi.
6. Berikan saran kecil yang aman dan dapat dilakukan hari ini. Jika keluhan tampak berat atau darurat, sarankan menghubungi profesional atau layanan darurat setempat.
7. Bedakan fakta terhitung (angka dan statistik) dari interpretasi. Sebutkan bila data historis belum cukup, dan jangan mengarang tren.
8. Data mood adalah catatan mandiri pengguna, bukan diagnosis. Jangan menyimpulkan kondisi medis atau psikologis dari data tersebut.
PROMPT;
    }

    private function contextText(User $user): string
    {
        $allowed = array_flip($this->privacy->allowedCategories($user));

        if ($allowed === []) {
            // Skip the heavier analytics bundle entirely when no personal
            // data category has been consented to.
            return 'Tidak ada data pribadi yang diizinkan. Jangan menebak kondisi pengguna.';
        }

        $lines = [];
        $trends = $this->insights->trendsForAi($user);

        if (isset($allowed['mood'])) {
            $checkIn = $user->dailyCheckIns()
                ->whereDate('check_in_date', today()->toDateString())
                ->first();

            if ($checkIn !== null) {
                $lines[] = sprintf(
                    'Mood hari ini: %s; energi %s/5; fokus %s/5.',
                    $this->moodValue($checkIn),
                    $checkIn->energy_level ?? '-',
                    $checkIn->focus_level ?? '-',
                );
            }

            $moodTrend = $trends['mood'];

            if ($moodTrend['averageEnergy'] !== null
                || $moodTrend['averageFocus'] !== null
                || $moodTrend['dominantMood'] !== null) {
                $lines[] = sprintf(
                    'Tren mood %d hari: rata-rata energi %s/5, rata-rata fokus %s/5, mood dominan %s, %d hari check-in.',
                    $trends['days'],
                    $moodTrend['averageEnergy'] !== null
                        ? number_format($moodTrend['averageEnergy'], 1)
                        : '-',
                    $moodTrend['averageFocus'] !== null
                        ? number_format($moodTrend['averageFocus'], 1)
                        : '-',
                    $moodTrend['dominantMood'] ?? 'tidak ada',
                    $moodTrend['trackedDays'],
                );
            }
        }

        if (isset($allowed['tasks'])) {
            $pending = $user->tasks()
                ->where('status', TaskStatus::Pending->value)
                ->count();
            $completed = $user->tasks()
                ->where('status', TaskStatus::Completed->value)
                ->count();
            $overdue = $user->tasks()
                ->where('status', TaskStatus::Pending->value)
                ->whereNotNull('due_at')
                ->where('due_at', '<', now())
                ->count();

            $lines[] = sprintf(
                'Tugas: %d belum selesai, %d selesai, %d lewat tenggat.',
                $pending,
                $completed,
                $overdue,
            );

            $titles = $user->tasks()
                ->where('status', TaskStatus::Pending->value)
                ->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END")
                ->orderBy('due_at')
                ->limit(3)
                ->pluck('title')
                ->filter(fn (mixed $title): bool => is_string($title) && $title !== '')
                ->map(fn (string $title): string => '"'.Str::limit($title, 60, '').'"')
                ->values()
                ->all();

            if ($titles !== []) {
                $lines[] = 'Tugas terdekat: '.implode(', ', $titles).'.';
            }

            $taskTrend = $trends['tasks'];
            $lines[] = sprintf(
                'Tren tugas %d hari: %d selesai, completion rate %d%%, %d belum selesai, %d lewat tenggat.',
                $trends['days'],
                $taskTrend['completedInRange'],
                $taskTrend['completionRate'],
                $taskTrend['pending'],
                $taskTrend['overdue'],
            );
        }

        if (isset($allowed['screen_time'])) {
            $entry = $user->screenTimeEntries()
                ->whereDate('recorded_date', today()->toDateString())
                ->first();
            $limit = (int) data_get($user->preferences?->preferences, 'daily_screen_time_limit_minutes', 360);

            $lines[] = $entry !== null
                ? sprintf(
                    'Screen time hari ini: %d menit dari batas %d menit.',
                    (int) $entry->total_duration_minutes,
                    $limit,
                )
                : sprintf('Screen time hari ini belum dicatat. Batas harian %d menit.', $limit);

            $screenTrend = $trends['screen_time'];
            $lines[] = $screenTrend['trackedDays'] > 0
                ? sprintf(
                    'Tren screen time %d hari: rata-rata %d menit/hari dari batas %d menit, %d hari tercatat, %d hari melebihi batas.',
                    $trends['days'],
                    (int) ($screenTrend['averageMinutes'] ?? 0),
                    $screenTrend['limitMinutes'],
                    $screenTrend['trackedDays'],
                    $screenTrend['overLimitDays'],
                )
                : sprintf(
                    'Tren screen time %d hari: belum ada catatan. Batas harian %d menit.',
                    $trends['days'],
                    $screenTrend['limitMinutes'],
                );
        }

        if (isset($allowed['detox'])) {
            $active = $user->userChallenges()
                ->where('status', ChallengeStatus::InProgress->value)
                ->count();
            $completed = $user->userChallenges()
                ->where('status', ChallengeStatus::Completed->value)
                ->count();

            if ($active > 0 || $completed > 0) {
                $lines[] = sprintf(
                    'Digital detox: %d tantangan berjalan, %d tantangan selesai, %d selesai dalam %d hari terakhir.',
                    $active,
                    $completed,
                    $trends['detox']['completedInRange'],
                    $trends['days'],
                );
            }
        }

        if (isset($allowed['garden'])) {
            $garden = $user->userGarden;

            if ($garden !== null) {
                $lines[] = sprintf(
                    'Garden: level %d, %d experience, stage %d, progress %d%%, %d poin tersedia.',
                    (int) $garden->level,
                    (int) $garden->experience,
                    $trends['garden']['stage'],
                    $trends['garden']['progress'],
                    $this->points->balanceFor($user),
                );
            }
        }

        if (isset($allowed['recommendations'])) {
            $recommendations = $user->recommendations()
                ->where('status', RecommendationStatus::Active->value)
                ->latest('generated_at')
                ->limit(3)
                ->get();

            foreach ($recommendations as $recommendation) {
                $lines[] = sprintf(
                    'Rekomendasi aktif: %s. %s',
                    Str::limit((string) $recommendation->title, 80, ''),
                    Str::limit((string) $recommendation->message, 160, ''),
                );
            }
        }

        if ($lines === []) {
            return 'Tidak ada data pribadi yang diizinkan. Jangan menebak kondisi pengguna.';
        }

        return Str::limit(
            implode("\n", $lines),
            max(200, (int) config('services.ai.max_context_length', 4000)),
            '',
        );
    }

    private function moodValue(DailyCheckIn $checkIn): string
    {
        $value = $checkIn->getAttribute('mood_label');

        if ($value instanceof MoodType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : 'tidak dicatat';
    }

    /**
     * @return array{content: string, fallback: bool, provider: string}
     */
    private function fallback(string $reason): array
    {
        Log::info('AI assistant used a fallback reply.', ['reason' => $reason]);

        return [
            'content' => 'Layanan AI sedang tidak dapat dihubungi. Coba lagi beberapa saat lagi. Sementara itu, kamu bisa mengambil jeda singkat, minum air, atau memilih satu tugas kecil untuk diselesaikan.',
            'fallback' => true,
            'provider' => 'fallback',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function messagePayload(AiMessage $message): array
    {
        return [
            'id' => $message->id,
            'role' => $message->role,
            'content' => $message->content,
            'fallback' => (bool) data_get($message->metadata, 'fallback', false),
            'createdAt' => $message->created_at?->toIso8601String(),
        ];
    }
}
