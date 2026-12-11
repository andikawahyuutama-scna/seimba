<?php

namespace App\Services;

use App\Enums\RecommendationPriority;
use App\Enums\RecommendationStatus;
use App\Enums\RecommendationType;
use App\Models\Recommendation;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class RecommendationService
{
    public const ENGINE_VERSION = 'life-balance-rule-v1';

    public const ANALYSIS_TYPE = 'life_balance';

    public function __construct(private readonly LifeBalanceService $lifeBalance) {}

    /**
     * @return Collection<int, Recommendation>
     */
    public function activeFor(User $user): Collection
    {
        return $user->recommendations()
            ->where('status', RecommendationStatus::Active->value)
            ->orderByRaw("CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END")
            ->orderByDesc('generated_at')
            ->get();
    }

    /**
     * Generate deterministic recommendations for the current day.
     *
     * @return Collection<int, Recommendation>
     */
    public function generate(User $user, bool $force = false): Collection
    {
        $today = today();

        $alreadyGenerated = $user->recommendationLogs()
            ->where('analysis_type', self::ANALYSIS_TYPE)
            ->whereDate('created_at', $today->toDateString())
            ->exists();

        if (! $force && $alreadyGenerated) {
            return $this->activeFor($user);
        }

        return DB::transaction(function () use ($user, $today): Collection {
            $analysis = $this->lifeBalance->analyze($user);
            $candidates = $this->candidates($analysis['signals']);
            $keptIds = [];

            foreach ($candidates as $candidate) {
                $recommendation = $user->recommendations()
                    ->where('recommendation_type', $candidate['type']->value)
                    ->where('status', RecommendationStatus::Active->value)
                    ->whereDate('generated_at', $today->toDateString())
                    ->first();

                $attributes = [
                    'title' => $candidate['title'],
                    'message' => $candidate['message'],
                    'rationale' => $candidate['rationale'],
                    'priority' => $candidate['priority'],
                    'context' => $candidate['context'],
                    'generated_at' => now(),
                    'expires_at' => $today->copy()->endOfDay(),
                ];

                if ($recommendation !== null) {
                    $recommendation->fill($attributes)->save();
                } else {
                    $recommendation = $user->recommendations()->create($attributes + [
                        'recommendation_type' => $candidate['type'],
                        'status' => RecommendationStatus::Active,
                    ]);
                }

                $keptIds[] = $recommendation->id;

                $user->recommendationLogs()->create([
                    'recommendation_id' => $recommendation->id,
                    'analysis_type' => self::ANALYSIS_TYPE,
                    'input_snapshot' => $analysis['input'] + ['signals' => $analysis['signals']],
                    'output_snapshot' => [
                        'candidate' => $candidate,
                        'recommendation_id' => $recommendation->id,
                    ],
                    'engine_version' => self::ENGINE_VERSION,
                ]);
            }

            $stale = $user->recommendations()
                ->where('status', RecommendationStatus::Active->value);

            if ($keptIds !== []) {
                $stale->whereNotIn('id', $keptIds);
            }

            $stale->update(['status' => RecommendationStatus::Expired->value]);

            return $this->activeFor($user);
        });
    }

    /**
     * @param  array<string, mixed>  $signals
     * @return list<array<string, mixed>>
     */
    private function candidates(array $signals): array
    {
        $candidates = [];
        $screenMinutes = (int) $signals['screen_time_minutes'];
        $screenLimit = (int) $signals['screen_time_limit_minutes'];
        $overdueTasks = (int) $signals['overdue_tasks'];
        $highPriority = (int) $signals['high_priority_pending'];
        $pendingTasks = (int) $signals['pending_tasks'];

        if (! $signals['has_check_in_today']) {
            $candidates[] = $this->candidate(
                RecommendationType::CheckIn,
                RecommendationPriority::Medium,
                'Catat mood dan energimu hari ini',
                'Luangkan satu menit untuk mencatat mood, energi, dan fokus agar rekomendasi hari ini lebih sesuai dengan kondisimu.',
                'Belum ada check-in tercatat untuk tanggal ini, sehingga engine belum memiliki data kondisi diri yang cukup.',
                'no_check_in_today',
                ['has_check_in_today' => false],
            );
        }

        if ($signals['has_check_in_today'] && ($signals['low_energy'] || $signals['low_focus'])) {
            $candidates[] = $this->candidate(
                RecommendationType::Rest,
                RecommendationPriority::High,
                'Ambil jeda pemulihan singkat',
                'Energi atau fokusmu tercatat rendah. Coba jeda singkat, regangkan tubuh, dan minum air sebelum melanjutkan aktivitas berat.',
                sprintf(
                    'Check-in hari ini mencatat energi %s/5 dan fokus %s/5, sehingga aktivitas berat sebaiknya didahului jeda pemulihan.',
                    $signals['energy_level'] ?? '-',
                    $signals['focus_level'] ?? '-',
                ),
                'low_energy_or_focus',
                [
                    'energy_level' => $signals['energy_level'],
                    'focus_level' => $signals['focus_level'],
                ],
            );
        }

        if ($overdueTasks > 0) {
            $candidates[] = $this->candidate(
                RecommendationType::TaskPriority,
                RecommendationPriority::High,
                'Rapikan tugas yang sudah lewat tenggat',
                sprintf(
                    'Ada %d tugas melewati tenggat. Pilih satu tugas paling penting, jadwalkan ulang, lalu selesaikan sebelum menambah tugas baru.',
                    $overdueTasks,
                ),
                sprintf(
                    'Terdapat %d tugas berstatus belum selesai dengan waktu tenggat yang sudah terlewati.',
                    $overdueTasks,
                ),
                'overdue_tasks',
                ['overdue_tasks' => $overdueTasks],
            );
        }

        if ($highPriority >= 3) {
            $candidates[] = $this->candidate(
                RecommendationType::Focus,
                RecommendationPriority::Medium,
                'Fokuskan satu sesi pada prioritas tinggi',
                'Pilih satu tugas prioritas tinggi dan kerjakan dalam satu sesi fokus sebelum beralih ke tugas lain.',
                sprintf(
                    'Terdapat %d tugas prioritas tinggi yang belum selesai, sehingga memecah fokus berisiko menurunkan penyelesaian.',
                    $highPriority,
                ),
                'high_priority_pending',
                ['high_priority_pending' => $highPriority],
            );
        } elseif ($pendingTasks > 0 && $overdueTasks === 0) {
            $candidates[] = $this->candidate(
                RecommendationType::Focus,
                RecommendationPriority::Low,
                'Selesaikan satu tugas kecil berikutnya',
                'Pilih satu tugas yang paling dekat tenggatnya dan selesaikan dalam satu blok waktu singkat.',
                sprintf(
                    'Terdapat %d tugas yang masih menunggu dan belum melewati tenggat.',
                    $pendingTasks,
                ),
                'pending_tasks',
                ['pending_tasks' => $pendingTasks],
            );
        }

        if ($signals['screen_time_over_limit']) {
            $overLimit = $screenMinutes - $screenLimit;
            $candidates[] = $this->candidate(
                RecommendationType::ScreenTime,
                $overLimit >= 120
                    ? RecommendationPriority::High
                    : RecommendationPriority::Medium,
                'Kurangi waktu layar pada sesi berikutnya',
                'Waktu layar hari ini sudah melewati batas yang kamu tetapkan. Coba jeda tanpa layar sebelum melanjutkan aktivitas berikutnya.',
                sprintf(
                    'Screen time tercatat %d menit, melewati batas %d menit sebanyak %d menit.',
                    $screenMinutes,
                    $screenLimit,
                    $overLimit,
                ),
                'screen_time_over_limit',
                [
                    'screen_time_minutes' => $screenMinutes,
                    'limit_minutes' => $screenLimit,
                ],
            );
        }

        if ($signals['strong_energy'] && (int) $signals['completed_tasks_today'] > 0) {
            $candidates[] = $this->candidate(
                RecommendationType::PositiveHabit,
                RecommendationPriority::Low,
                'Pertahankan ritme yang sudah berjalan',
                'Energi dan fokusmu cukup baik, dan sudah ada tugas yang selesai hari ini. Jaga ritme dengan jeda teratur.',
                sprintf(
                    'Check-in mencatat energi %s/5 dan fokus %s/5, dengan %d tugas selesai hari ini.',
                    $signals['energy_level'],
                    $signals['focus_level'],
                    $signals['completed_tasks_today'],
                ),
                'positive_energy_and_completed_task',
                [
                    'energy_level' => $signals['energy_level'],
                    'focus_level' => $signals['focus_level'],
                    'completed_tasks_today' => $signals['completed_tasks_today'],
                ],
            );
        }

        if ($candidates === []) {
            $candidates[] = $this->candidate(
                RecommendationType::PositiveHabit,
                RecommendationPriority::Low,
                'Mulai satu langkah kecil hari ini',
                'Belum ada sinyal yang memerlukan perhatian khusus. Pilih satu aktivitas kecil yang ingin kamu selesaikan hari ini.',
                'Tidak ditemukan tugas tertunda, screen time berlebih, atau kondisi energi/fokus rendah dari data yang tersedia.',
                'no_specific_signal',
                [],
            );
        }

        usort($candidates, function (array $first, array $second): int {
            return $this->priorityRank($first['priority']) <=> $this->priorityRank($second['priority']);
        });

        return $candidates;
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function candidate(
        RecommendationType $type,
        RecommendationPriority $priority,
        string $title,
        string $message,
        string $rationale,
        string $rule,
        array $context,
    ): array {
        return [
            'type' => $type,
            'priority' => $priority,
            'title' => $title,
            'message' => $message,
            'rationale' => $rationale,
            'context' => ['rule' => $rule] + $context,
        ];
    }

    private function priorityRank(RecommendationPriority $priority): int
    {
        return match ($priority) {
            RecommendationPriority::High => 1,
            RecommendationPriority::Medium => 2,
            RecommendationPriority::Low => 3,
        };
    }
}
