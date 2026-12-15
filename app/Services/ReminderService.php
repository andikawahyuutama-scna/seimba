<?php

namespace App\Services;

use App\Enums\NotificationCategory;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\UniqueConstraintViolationException;
use Throwable;

/**
 * @phpstan-type ReminderCandidate array{
 *     type: string,
 *     category: NotificationCategory,
 *     priority: int,
 *     title: string,
 *     message: string,
 *     actionUrl: string,
 *     icon: string,
 *     dedupeKey: string,
 *     cooldownHours: int,
 *     referenceType: string|null,
 *     referenceId: int|null,
 *     scheduledFor: CarbonImmutable|null,
 *     order: int
 * }
 * @phpstan-type CandidateSummary array{
 *     type: string,
 *     priority: int,
 *     dedupeKey: string,
 *     referenceType: string|null,
 *     referenceId: int|null,
 *     actionUrl: string
 * }
 * @phpstan-type SkippedSummary array{
 *     type: string,
 *     dedupeKey: string,
 *     priority: int,
 *     reason: string
 * }
 * @phpstan-type EvaluationResult array{
 *     enabled: bool,
 *     dryRun: bool,
 *     timezone: string,
 *     localDate: string,
 *     localTime: string,
 *     quietHours: bool,
 *     sent: list<string>,
 *     selected: list<CandidateSummary>,
 *     skipped: list<SkippedSummary>
 * }
 */
class ReminderService
{
    private const MAX_TASK_REMINDERS_PER_RUN = 3;

    private const WORK_ACTIVITY_TYPES = ['focus', 'study', 'work'];

    private const BREAK_ACTIVITY_TYPES = ['break', 'rest'];

    private const DEFAULT_DAILY_LIMIT = 5;

    private const MAX_DAILY_LIMIT = 10;

    public function __construct(
        private readonly NotificationService $notifications,
        private readonly PreferenceService $preferences,
        private readonly ScreenTimeService $screenTime,
    ) {}

    /**
     * Backwards-compatible entry point used by existing callers and tests.
     *
     * @return list<string>
     */
    public function sendDueFor(User $user, ?CarbonInterface $now = null): array
    {
        return $this->evaluateFor($user, $now, false)['sent'];
    }

    /**
     * Evaluate, rank, and optionally deliver the most relevant reminder for a
     * user. Dry-run performs the same reads and ranking without creating any
     * notifications or reminder delivery records.
     *
     * @return EvaluationResult
     */
    public function evaluateFor(
        User $user,
        ?CarbonInterface $now = null,
        bool $dryRun = false,
    ): array {
        $preferences = $this->preferences->for($user);
        $timezone = $this->safeTimezone($preferences['timezone'] ?? null);
        $localNow = CarbonImmutable::instance($now ?? now())->setTimezone($timezone);
        $quietHours = $this->isQuietHours($preferences, $localNow);

        /** @var EvaluationResult $result */
        $result = [
            'enabled' => false,
            'dryRun' => $dryRun,
            'timezone' => $timezone,
            'localDate' => $localNow->toDateString(),
            'localTime' => $localNow->format('H:i'),
            'quietHours' => $quietHours,
            'sent' => [],
            'selected' => [],
            'skipped' => [],
        ];

        if (
            ! (bool) ($preferences['notifications'] ?? true)
            || ! (bool) ($preferences['reminder_enabled'] ?? true)
        ) {
            return $result;
        }

        $result['enabled'] = true;

        if ($quietHours) {
            return $result;
        }

        $categories = is_array($preferences['reminder_categories'] ?? null)
            ? $preferences['reminder_categories']
            : [];
        $candidates = $this->collectCandidates($user, $preferences, $categories, $localNow);

        $remaining = [];

        foreach ($candidates as $candidate) {
            if ($this->alreadyDelivered($user, $candidate)) {
                $result['skipped'][] = $this->skippedSummary($candidate, 'duplicate');

                continue;
            }

            $remaining[] = $candidate;
        }

        $remaining = $this->rank($remaining);

        $dailyLimit = max(
            1,
            min(
                self::MAX_DAILY_LIMIT,
                (int) ($preferences['daily_reminder_limit'] ?? config('reminders.default_daily_limit', self::DEFAULT_DAILY_LIMIT)),
            ),
        );
        $sentToday = $user->reminderDeliveries()
            ->whereBetween('sent_at', [
                $localNow->startOfDay()->setTimezone($this->appTimezone()),
                $localNow->endOfDay()->setTimezone($this->appTimezone()),
            ])
            ->count();
        $remainingToday = max(0, $dailyLimit - $sentToday);
        $maxPerRun = max(1, (int) config('reminders.max_per_run', 1));
        $batchLimit = min($remainingToday, $maxPerRun);

        if ($batchLimit <= 0) {
            foreach ($remaining as $candidate) {
                $result['skipped'][] = $this->skippedSummary($candidate, 'frequency_limit');
            }

            return $result;
        }

        $selected = array_slice($remaining, 0, $batchLimit);

        foreach (array_slice($remaining, $batchLimit) as $candidate) {
            $result['skipped'][] = $this->skippedSummary($candidate, 'frequency_limit');
        }

        if ($dryRun) {
            foreach ($selected as $candidate) {
                $result['selected'][] = $this->candidateSummary($candidate);
            }

            return $result;
        }

        foreach ($selected as $candidate) {
            if ($this->alreadyDelivered($user, $candidate)) {
                $result['skipped'][] = $this->skippedSummary($candidate, 'duplicate');

                continue;
            }

            try {
                $delivery = $user->reminderDeliveries()->create([
                    'reminder_type' => $candidate['type'],
                    'reference_type' => $candidate['referenceType'],
                    'reference_id' => $candidate['referenceId'],
                    'scheduled_for' => $candidate['scheduledFor']?->setTimezone($this->appTimezone()),
                    'sent_at' => $localNow->setTimezone($this->appTimezone()),
                    'deduplication_key' => $candidate['dedupeKey'],
                ]);
            } catch (UniqueConstraintViolationException) {
                $result['skipped'][] = $this->skippedSummary($candidate, 'duplicate');

                continue;
            }

            try {
                $delivered = $this->notifications->sendOnce(
                    $user,
                    $candidate['dedupeKey'],
                    $candidate['category'],
                    $candidate['title'],
                    $candidate['message'],
                    $candidate['actionUrl'],
                    $candidate['icon'],
                    $candidate['cooldownHours'],
                );

                if (! $delivered) {
                    $delivery->delete();
                    $result['skipped'][] = $this->skippedSummary($candidate, 'duplicate');

                    continue;
                }
            } catch (Throwable $exception) {
                $delivery->delete();

                throw $exception;
            }

            $result['selected'][] = $this->candidateSummary($candidate);
            $result['sent'][] = $candidate['dedupeKey'];
        }

        return $result;
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @return list<ReminderCandidate>
     */
    private function collectCandidates(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
    ): array {
        /** @var list<ReminderCandidate> $candidates */
        $candidates = [];
        $order = 0;

        $this->collectCheckInCandidate($user, $preferences, $categories, $localNow, $candidates, $order);
        $this->collectTaskCandidates($user, $categories, $localNow, $candidates, $order);
        $this->collectScreenTimeCandidate($user, $preferences, $categories, $localNow, $candidates, $order);
        $this->collectWorkBreakCandidate($user, $preferences, $categories, $localNow, $candidates, $order);
        $this->collectDigitalHabitCandidate($user, $categories, $localNow, $candidates, $order);
        $this->collectWeeklyInsightCandidate($user, $categories, $localNow, $candidates, $order);

        return $candidates;
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @param  list<ReminderCandidate>  $candidates
     */
    private function collectCheckInCandidate(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
        array &$candidates,
        int &$order,
    ): void {
        if (! $this->enabled($categories, 'daily_check_in')) {
            return;
        }

        $target = $this->minutesFromTime((string) ($preferences['daily_check_in_time'] ?? '08:00'));

        if ($this->minutesOfDay($localNow) < $target) {
            return;
        }

        $date = $localNow->toDateString();
        $hasCheckIn = $user->dailyCheckIns()
            ->whereDate('check_in_date', $date)
            ->exists();

        if ($hasCheckIn) {
            return;
        }

        $candidates[] = [
            'type' => 'check_in',
            'category' => NotificationCategory::CheckIns,
            'priority' => $this->priority('check_in'),
            'title' => 'Waktunya check-in hari ini',
            'message' => 'Luangkan satu menit untuk mencatat mood, energi, dan fokusmu.',
            'actionUrl' => '/mood-energy',
            'icon' => 'smile',
            'dedupeKey' => 'daily-check-in:'.$date,
            'cooldownHours' => 20,
            'referenceType' => null,
            'referenceId' => null,
            'scheduledFor' => $localNow->startOfDay()->addMinutes($target),
            'order' => $order++,
        ];
    }

    /**
     * @param  array<string, mixed>  $categories
     * @param  list<ReminderCandidate>  $candidates
     */
    private function collectTaskCandidates(
        User $user,
        array $categories,
        CarbonImmutable $localNow,
        array &$candidates,
        int &$order,
    ): void {
        $date = $localNow->toDateString();
        $appNow = $localNow->setTimezone($this->appTimezone());

        if ($this->enabled($categories, 'upcoming_tasks')) {
            $windowEnd = $appNow->addDay();

            // Use the existing task schedule when a task has no deadline, but
            // never invent a due date for it.
            $upcoming = $user->tasks()
                ->where('status', TaskStatus::Pending->value)
                ->whereNull('completed_at')
                ->where(function ($query) use ($appNow, $windowEnd): void {
                    $query->where(function ($query) use ($appNow, $windowEnd): void {
                        $query->whereNotNull('due_at')
                            ->whereBetween('due_at', [$appNow, $windowEnd]);
                    })->orWhere(function ($query) use ($appNow, $windowEnd): void {
                        $query->whereNull('due_at')
                            ->whereNotNull('scheduled_start_at')
                            ->whereBetween('scheduled_start_at', [$appNow, $windowEnd]);
                    });
                })
                ->orderByRaw('COALESCE(due_at, scheduled_start_at)')
                ->limit(self::MAX_TASK_REMINDERS_PER_RUN)
                ->get();

            foreach ($upcoming as $task) {
                $hasDeadline = $task->due_at !== null;
                $scheduledFor = $hasDeadline ? $task->due_at : $task->scheduled_start_at;

                $candidates[] = [
                    'type' => 'upcoming_task',
                    'category' => NotificationCategory::Tasks,
                    'priority' => $this->priority('upcoming_task') + $this->taskPriorityBonus($task->priority),
                    'title' => $hasDeadline
                        ? 'Tugas mendekati tenggat'
                        : 'Tugas terjadwal mendekati waktu',
                    'message' => $hasDeadline
                        ? sprintf(
                            '"%s" jatuh tempo dalam 24 jam. Sisihkan waktu untuk menyelesaikannya.',
                            $task->title,
                        )
                        : sprintf(
                            '"%s" dijadwalkan dalam 24 jam. Siapkan waktu untuk mengerjakannya.',
                            $task->title,
                        ),
                    'actionUrl' => '/task-planner',
                    'icon' => 'list-todo',
                    'dedupeKey' => 'task-upcoming:'.$task->id.':'.$date,
                    'cooldownHours' => 20,
                    'referenceType' => 'task',
                    'referenceId' => $task->id,
                    'scheduledFor' => $scheduledFor !== null
                        ? CarbonImmutable::instance($scheduledFor)
                        : null,
                    'order' => $order++,
                ];
            }
        }

        if (! $this->enabled($categories, 'overdue_tasks')) {
            return;
        }

        $overdue = $user->tasks()
            ->where('status', TaskStatus::Pending->value)
            ->whereNull('completed_at')
            ->whereNotNull('due_at')
            ->where('due_at', '<', $appNow)
            ->orderBy('due_at')
            ->limit(self::MAX_TASK_REMINDERS_PER_RUN)
            ->get();

        foreach ($overdue as $task) {
            $candidates[] = [
                'type' => 'overdue_task',
                'category' => NotificationCategory::Tasks,
                'priority' => $this->priority('overdue_task') + $this->taskPriorityBonus($task->priority),
                'title' => 'Tugas melewati tenggat',
                'message' => sprintf(
                    '"%s" sudah melewati tenggat. Pilih satu langkah kecil untuk memulainya lagi.',
                    $task->title,
                ),
                'actionUrl' => '/task-planner',
                'icon' => 'list-todo',
                'dedupeKey' => 'task-overdue:'.$task->id.':'.$date,
                'cooldownHours' => 20,
                'referenceType' => 'task',
                'referenceId' => $task->id,
                'scheduledFor' => $task->due_at !== null
                    ? CarbonImmutable::instance($task->due_at)
                    : null,
                'order' => $order++,
            ];
        }
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @param  list<ReminderCandidate>  $candidates
     */
    private function collectScreenTimeCandidate(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
        array &$candidates,
        int &$order,
    ): void {
        if (! $this->enabled($categories, 'screen_time')) {
            return;
        }

        $summary = $this->screenTime->summaryForDate($user, $localNow);

        if (! $summary['hasData'] || $summary['totalMinutes'] <= $summary['limitMinutes']) {
            return;
        }

        $candidates[] = [
            'type' => 'screen_time',
            'category' => NotificationCategory::ScreenTime,
            'priority' => $this->priority('screen_time'),
            'title' => 'Screen time melewati batas',
            'message' => sprintf(
                'Hari ini kamu sudah mencatat %d menit layar dari batas %d menit. Coba jeda singkat tanpa layar.',
                $summary['totalMinutes'],
                $summary['limitMinutes'],
            ),
            'actionUrl' => '/screen-time',
            'icon' => 'smartphone',
            'dedupeKey' => 'screen-time-over-limit:'.$localNow->toDateString(),
            'cooldownHours' => 20,
            'referenceType' => null,
            'referenceId' => null,
            'scheduledFor' => null,
            'order' => $order++,
        ];
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @param  list<ReminderCandidate>  $candidates
     */
    private function collectWorkBreakCandidate(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
        array &$candidates,
        int &$order,
    ): void {
        if (! $this->enabled($categories, 'work_break')) {
            return;
        }

        $breakMinutes = max(1, (int) ($preferences['preferred_break_duration'] ?? 5));
        $appNow = $localNow->setTimezone($this->appTimezone());
        $latest = $user->activities()
            ->whereIn('activity_type', self::WORK_ACTIVITY_TYPES)
            ->where('started_at', '>=', $appNow->subHours(12))
            ->latest('started_at')
            ->first();

        if (! $latest instanceof Activity || $latest->ended_at === null) {
            return;
        }

        $endedAt = CarbonImmutable::instance($latest->ended_at);
        $breakDueAt = $endedAt->addMinutes($breakMinutes);

        if ($breakDueAt->greaterThan($localNow)) {
            return;
        }

        $hasBreak = $user->activities()
            ->whereIn('activity_type', self::BREAK_ACTIVITY_TYPES)
            ->where('started_at', '>', $latest->ended_at)
            ->exists();

        if ($hasBreak) {
            return;
        }

        $candidates[] = [
            'type' => 'work_break',
            'category' => NotificationCategory::Habits,
            'priority' => $this->priority('work_break'),
            'title' => 'Saatnya jeda sejenak',
            'message' => sprintf(
                'Kamu sudah menyelesaikan satu blok fokus. Ambil jeda %d menit sebelum sesi berikutnya.',
                $breakMinutes,
            ),
            'actionUrl' => '/task-planner',
            'icon' => 'leaf',
            'dedupeKey' => 'work-break:'.$latest->id,
            'cooldownHours' => 6,
            'referenceType' => 'activity',
            'referenceId' => $latest->id,
            'scheduledFor' => $breakDueAt,
            'order' => $order++,
        ];
    }

    /**
     * @param  array<string, mixed>  $categories
     * @param  list<ReminderCandidate>  $candidates
     */
    private function collectDigitalHabitCandidate(
        User $user,
        array $categories,
        CarbonImmutable $localNow,
        array &$candidates,
        int &$order,
    ): void {
        if (! $this->enabled($categories, 'digital_habits') || $localNow->hour < 17) {
            return;
        }

        $hasOfflineActivity = $user->activities()
            ->where('is_offline', true)
            ->whereBetween('started_at', [
                $localNow->startOfDay()->setTimezone($this->appTimezone()),
                $localNow->endOfDay()->setTimezone($this->appTimezone()),
            ])
            ->exists();

        if ($hasOfflineActivity) {
            return;
        }

        $candidates[] = [
            'type' => 'digital_habit',
            'category' => NotificationCategory::Habits,
            'priority' => $this->priority('digital_habit'),
            'title' => 'Seimbangkan sisa hari ini',
            'message' => 'Belum ada aktivitas offline hari ini. Coba jalan singkat, regangkan tubuh, atau baca tanpa layar.',
            'actionUrl' => '/digital-detox',
            'icon' => 'leaf',
            'dedupeKey' => 'digital-habit:'.$localNow->toDateString(),
            'cooldownHours' => 20,
            'referenceType' => null,
            'referenceId' => null,
            'scheduledFor' => $localNow->startOfDay()->setTime(17, 0),
            'order' => $order++,
        ];
    }

    /**
     * @param  array<string, mixed>  $categories
     * @param  list<ReminderCandidate>  $candidates
     */
    private function collectWeeklyInsightCandidate(
        User $user,
        array $categories,
        CarbonImmutable $localNow,
        array &$candidates,
        int &$order,
    ): void {
        if (! $this->enabled($categories, 'weekly_insight')) {
            return;
        }

        if ($localNow->dayOfWeek !== CarbonInterface::SUNDAY || $localNow->hour < 19) {
            return;
        }

        $candidates[] = [
            'type' => 'weekly_insight',
            'category' => NotificationCategory::Insights,
            'priority' => $this->priority('weekly_insight'),
            'title' => 'Insight mingguanmu siap',
            'message' => 'Lihat rangkuman tren mood, screen time, dan produktivitas minggu ini.',
            'actionUrl' => '/personal-insight',
            'icon' => 'sparkles',
            'dedupeKey' => 'weekly-insight:'.$localNow->isoWeekYear().'-'.$localNow->isoWeek(),
            'cooldownHours' => 24 * 7,
            'referenceType' => null,
            'referenceId' => null,
            'scheduledFor' => $localNow->startOfDay()->setTime(19, 0),
            'order' => $order++,
        ];
    }

    /**
     * @param  ReminderCandidate  $candidate
     */
    private function alreadyDelivered(User $user, array $candidate): bool
    {
        return $user->reminderDeliveries()
            ->where('deduplication_key', $candidate['dedupeKey'])
            ->exists()
            || $this->notifications->recentlySent(
                $user,
                $candidate['dedupeKey'],
                $candidate['cooldownHours'],
            );
    }

    /**
     * @param  list<ReminderCandidate>  $candidates
     * @return list<ReminderCandidate>
     */
    private function rank(array $candidates): array
    {
        usort(
            $candidates,
            static fn (array $left, array $right): int => ($right['priority'] <=> $left['priority'])
                ?: ($left['order'] <=> $right['order']),
        );

        return $candidates;
    }

    /**
     * @param  ReminderCandidate  $candidate
     * @return CandidateSummary
     */
    private function candidateSummary(array $candidate): array
    {
        return [
            'type' => $candidate['type'],
            'priority' => $candidate['priority'],
            'dedupeKey' => $candidate['dedupeKey'],
            'referenceType' => $candidate['referenceType'],
            'referenceId' => $candidate['referenceId'],
            'actionUrl' => $candidate['actionUrl'],
        ];
    }

    /**
     * @param  ReminderCandidate  $candidate
     * @return SkippedSummary
     */
    private function skippedSummary(array $candidate, string $reason): array
    {
        return [
            'type' => $candidate['type'],
            'dedupeKey' => $candidate['dedupeKey'],
            'priority' => $candidate['priority'],
            'reason' => $reason,
        ];
    }

    /**
     * @param  array<string, mixed>  $preferences
     */
    private function isQuietHours(array $preferences, CarbonImmutable $localNow): bool
    {
        if (! (bool) ($preferences['quiet_hours_enabled'] ?? config('reminders.quiet_hours.enabled', false))) {
            return false;
        }

        $start = $this->minutesFromTime(
            (string) ($preferences['quiet_hours_start'] ?? config('reminders.quiet_hours.start', '22:00')),
            22 * 60,
        );
        $end = $this->minutesFromTime(
            (string) ($preferences['quiet_hours_end'] ?? config('reminders.quiet_hours.end', '07:00')),
            7 * 60,
        );

        if ($start === $end) {
            return false;
        }

        $now = $this->minutesOfDay($localNow);

        return $start < $end
            ? ($now >= $start && $now < $end)
            : ($now >= $start || $now < $end);
    }

    /**
     * @param  array<string, mixed>  $categories
     */
    private function enabled(array $categories, string $key): bool
    {
        return (bool) ($categories[$key] ?? false);
    }

    private function priority(string $type): int
    {
        return (int) config('reminders.priorities.'.$type, 0);
    }

    private function taskPriorityBonus(?TaskPriority $priority): int
    {
        if ($priority === null) {
            return 0;
        }

        return (int) config('reminders.task_priority_bonus.'.$priority->value, 0);
    }

    /**
     * A corrupted or outdated stored timezone must never abort the scheduler.
     */
    private function safeTimezone(mixed $value): string
    {
        if (is_string($value) && in_array($value, timezone_identifiers_list(), true)) {
            return $value;
        }

        $fallback = (string) config('app.timezone', 'Asia/Jakarta');

        return in_array($fallback, timezone_identifiers_list(), true)
            ? $fallback
            : 'UTC';
    }

    private function appTimezone(): string
    {
        $timezone = (string) config('app.timezone', 'Asia/Jakarta');

        return in_array($timezone, timezone_identifiers_list(), true)
            ? $timezone
            : 'UTC';
    }

    private function minutesOfDay(CarbonImmutable $time): int
    {
        return ($time->hour * 60) + $time->minute;
    }

    private function minutesFromTime(string $time, int $fallback = 480): int
    {
        if (preg_match('/^(\d{1,2}):(\d{2})$/', $time, $matches) !== 1) {
            return $fallback;
        }

        $hours = max(0, min(23, (int) $matches[1]));
        $minutes = max(0, min(59, (int) $matches[2]));

        return ($hours * 60) + $minutes;
    }
}
