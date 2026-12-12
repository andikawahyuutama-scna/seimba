<?php

namespace App\Services;

use App\Enums\NotificationCategory;
use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;

class ReminderService
{
    private const MAX_TASK_REMINDERS_PER_RUN = 3;

    private const WORK_ACTIVITY_TYPES = ['focus', 'study', 'work'];

    private const BREAK_ACTIVITY_TYPES = ['break', 'rest'];

    public function __construct(
        private readonly NotificationService $notifications,
        private readonly PreferenceService $preferences,
        private readonly ScreenTimeService $screenTime,
    ) {}

    /**
     * Send every reminder that is due for a user. Returns the dedupe keys that
     * produced a notification so the scheduler and tests can observe results.
     *
     * @return list<string>
     */
    public function sendDueFor(User $user, ?CarbonInterface $now = null): array
    {
        $preferences = $this->preferences->for($user);

        if (
            ! (bool) ($preferences['notifications'] ?? true)
            || ! (bool) ($preferences['reminder_enabled'] ?? true)
        ) {
            return [];
        }

        $timezone = $this->safeTimezone($preferences['timezone'] ?? null);

        $localNow = CarbonImmutable::instance($now ?? now())->setTimezone($timezone);
        $categories = is_array($preferences['reminder_categories'] ?? null)
            ? $preferences['reminder_categories']
            : [];

        $sent = [];

        $this->sendCheckInReminder($user, $preferences, $categories, $localNow, $sent);
        $this->sendTaskReminders($user, $categories, $localNow, $sent);
        $this->sendScreenTimeReminder($user, $preferences, $categories, $localNow, $sent);
        $this->sendWorkBreakReminder($user, $preferences, $categories, $localNow, $sent);
        $this->sendDigitalHabitReminder($user, $categories, $localNow, $sent);
        $this->sendWeeklyInsightReminder($user, $categories, $localNow, $sent);

        return $sent;
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @param  list<string>  $sent
     */
    private function sendCheckInReminder(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
        array &$sent,
    ): void {
        if (! $this->enabled($categories, 'daily_check_in')) {
            return;
        }

        $target = $this->minutesFromTime((string) ($preferences['daily_check_in_time'] ?? '08:00'));

        if ($this->minutesOfDay($localNow) < $target) {
            return;
        }

        $hasCheckIn = $user->dailyCheckIns()
            ->whereDate('check_in_date', $localNow->toDateString())
            ->exists();

        if ($hasCheckIn) {
            return;
        }

        $key = 'daily-check-in:'.$localNow->toDateString();

        if ($this->notifications->sendOnce(
            $user,
            $key,
            NotificationCategory::CheckIns,
            'Waktunya check-in hari ini',
            'Luangkan satu menit untuk mencatat mood, energi, dan fokusmu.',
            '/mood-energy',
            'smile',
            20,
        )) {
            $sent[] = $key;
        }
    }

    /**
     * @param  array<string, mixed>  $categories
     * @param  list<string>  $sent
     */
    private function sendTaskReminders(
        User $user,
        array $categories,
        CarbonImmutable $localNow,
        array &$sent,
    ): void {
        $date = $localNow->toDateString();
        $appNow = $localNow->setTimezone((string) config('app.timezone'));

        if ($this->enabled($categories, 'upcoming_tasks')) {
            $upcoming = $user->tasks()
                ->where('status', TaskStatus::Pending->value)
                ->whereNotNull('due_at')
                ->whereBetween('due_at', [
                    $appNow,
                    $appNow->addDay(),
                ])
                ->orderBy('due_at')
                ->limit(self::MAX_TASK_REMINDERS_PER_RUN)
                ->get();

            foreach ($upcoming as $task) {
                $key = 'task-upcoming:'.$task->id.':'.$date;

                if ($this->notifications->sendOnce(
                    $user,
                    $key,
                    NotificationCategory::Tasks,
                    'Tugas mendekati tenggat',
                    sprintf(
                        '"%s" jatuh tempo dalam 24 jam. Sisihkan waktu untuk menyelesaikannya.',
                        $task->title,
                    ),
                    '/task-planner',
                    'list-todo',
                    20,
                )) {
                    $sent[] = $key;
                }
            }
        }

        if (! $this->enabled($categories, 'overdue_tasks')) {
            return;
        }

        $overdue = $user->tasks()
            ->where('status', TaskStatus::Pending->value)
            ->whereNotNull('due_at')
            ->where('due_at', '<', $appNow)
            ->orderBy('due_at')
            ->limit(self::MAX_TASK_REMINDERS_PER_RUN)
            ->get();

        foreach ($overdue as $task) {
            $key = 'task-overdue:'.$task->id.':'.$date;

            if ($this->notifications->sendOnce(
                $user,
                $key,
                NotificationCategory::Tasks,
                'Tugas melewati tenggat',
                sprintf(
                    '"%s" sudah melewati tenggat. Pilih satu langkah kecil untuk memulainya lagi.',
                    $task->title,
                ),
                '/task-planner',
                'list-todo',
                20,
            )) {
                $sent[] = $key;
            }
        }
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @param  list<string>  $sent
     */
    private function sendScreenTimeReminder(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
        array &$sent,
    ): void {
        if (! $this->enabled($categories, 'screen_time')) {
            return;
        }

        $summary = $this->screenTime->summaryForDate($user, $localNow);

        if (! $summary['hasData'] || $summary['totalMinutes'] <= $summary['limitMinutes']) {
            return;
        }

        $key = 'screen-time-over-limit:'.$localNow->toDateString();

        if ($this->notifications->sendOnce(
            $user,
            $key,
            NotificationCategory::ScreenTime,
            'Screen time melewati batas',
            sprintf(
                'Hari ini kamu sudah mencatat %d menit layar dari batas %d menit. Coba jeda singkat tanpa layar.',
                $summary['totalMinutes'],
                $summary['limitMinutes'],
            ),
            '/screen-time',
            'smartphone',
            20,
        )) {
            $sent[] = $key;
        }
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @param  array<string, mixed>  $categories
     * @param  list<string>  $sent
     */
    private function sendWorkBreakReminder(
        User $user,
        array $preferences,
        array $categories,
        CarbonImmutable $localNow,
        array &$sent,
    ): void {
        if (! $this->enabled($categories, 'work_break')) {
            return;
        }

        $breakMinutes = max(1, (int) ($preferences['preferred_break_duration'] ?? 5));
        $appNow = $localNow->setTimezone((string) config('app.timezone'));
        $latest = $user->activities()
            ->whereIn('activity_type', self::WORK_ACTIVITY_TYPES)
            ->where('started_at', '>=', $appNow->subHours(12))
            ->latest('started_at')
            ->first();

        if (! $latest instanceof Activity || $latest->ended_at === null) {
            return;
        }

        if ($latest->ended_at->copy()->addMinutes($breakMinutes)->greaterThan($localNow)) {
            return;
        }

        $hasBreak = $user->activities()
            ->whereIn('activity_type', self::BREAK_ACTIVITY_TYPES)
            ->where('started_at', '>', $latest->ended_at)
            ->exists();

        if ($hasBreak) {
            return;
        }

        $key = 'work-break:'.$latest->id;

        if ($this->notifications->sendOnce(
            $user,
            $key,
            NotificationCategory::Habits,
            'Saatnya jeda sejenak',
            sprintf(
                'Kamu sudah menyelesaikan satu blok fokus. Ambil jeda %d menit sebelum sesi berikutnya.',
                $breakMinutes,
            ),
            '/task-planner',
            'leaf',
            6,
        )) {
            $sent[] = $key;
        }
    }

    /**
     * @param  array<string, mixed>  $categories
     * @param  list<string>  $sent
     */
    private function sendDigitalHabitReminder(
        User $user,
        array $categories,
        CarbonImmutable $localNow,
        array &$sent,
    ): void {
        if (! $this->enabled($categories, 'digital_habits') || $localNow->hour < 17) {
            return;
        }

        $hasOfflineActivity = $user->activities()
            ->where('is_offline', true)
            ->whereDate('started_at', $localNow->toDateString())
            ->exists();

        if ($hasOfflineActivity) {
            return;
        }

        $key = 'digital-habit:'.$localNow->toDateString();

        if ($this->notifications->sendOnce(
            $user,
            $key,
            NotificationCategory::Habits,
            'Seimbangkan sisa hari ini',
            'Belum ada aktivitas offline hari ini. Coba jalan singkat, regangkan tubuh, atau baca tanpa layar.',
            '/digital-detox',
            'leaf',
            20,
        )) {
            $sent[] = $key;
        }
    }

    /**
     * @param  array<string, mixed>  $categories
     * @param  list<string>  $sent
     */
    private function sendWeeklyInsightReminder(
        User $user,
        array $categories,
        CarbonImmutable $localNow,
        array &$sent,
    ): void {
        if (! $this->enabled($categories, 'weekly_insight')) {
            return;
        }

        if ($localNow->dayOfWeek !== CarbonInterface::SUNDAY || $localNow->hour < 19) {
            return;
        }

        $key = 'weekly-insight:'.$localNow->isoWeek();

        if ($this->notifications->sendOnce(
            $user,
            $key,
            NotificationCategory::Insights,
            'Insight mingguanmu siap',
            'Lihat rangkuman tren mood, screen time, dan produktivitas minggu ini.',
            '/personal-insight',
            'sparkles',
            24 * 7,
        )) {
            $sent[] = $key;
        }
    }

    /**
     * @param  array<string, mixed>  $categories
     */
    private function enabled(array $categories, string $key): bool
    {
        return (bool) ($categories[$key] ?? false);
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

    private function minutesOfDay(CarbonImmutable $time): int
    {
        return ($time->hour * 60) + $time->minute;
    }

    private function minutesFromTime(string $time): int
    {
        if (preg_match('/^(\d{1,2}):(\d{2})$/', $time, $matches) !== 1) {
            return 8 * 60;
        }

        $hours = max(0, min(23, (int) $matches[1]));
        $minutes = max(0, min(59, (int) $matches[2]));

        return ($hours * 60) + $minutes;
    }
}
