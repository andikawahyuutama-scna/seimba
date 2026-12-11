<?php

namespace App\Services;

use App\Enums\TaskStatus;
use App\Models\DailyCheckIn;
use App\Models\Task;
use App\Models\User;
use Illuminate\Support\Carbon;

class LifeBalanceService
{
    /**
     * Collect the available signals for the rule based recommendation engine.
     *
     * @return array{input: array<string, mixed>, signals: array<string, mixed>}
     */
    public function analyze(User $user): array
    {
        $today = today();
        $checkIn = $user->dailyCheckIns()
            ->whereDate('check_in_date', $today->toDateString())
            ->first();

        $recentCheckIns = $user->dailyCheckIns()
            ->whereDate('check_in_date', '>=', $today->copy()->subDays(6)->toDateString())
            ->whereDate('check_in_date', '<=', $today->toDateString())
            ->orderBy('check_in_date')
            ->get();

        $tasks = $user->tasks()->get();
        $pendingTasks = $tasks->filter(
            fn (Task $task): bool => $task->status !== TaskStatus::Completed,
        );
        $overdueTasks = $pendingTasks->filter(
            fn (Task $task): bool => $task->due_at !== null && $task->due_at->lt(now()),
        );
        $highPriorityPending = $pendingTasks->filter(
            fn (Task $task): bool => $task->priority?->value === 'high',
        );
        $completedToday = $tasks->filter(
            fn (Task $task): bool => $task->completed_at !== null
                && $task->completed_at->isSameDay($today),
        );

        $activities = $user->activities()
            ->whereDate('started_at', $today->toDateString())
            ->get();
        $offlineMinutes = (int) $activities
            ->where('is_offline', true)
            ->sum('duration_minutes');

        $screenTimeEntries = $user->screenTimeEntries()
            ->whereDate('recorded_date', $today->toDateString())
            ->get();
        $screenTimeMinutes = (int) $screenTimeEntries->sum('total_duration_minutes');

        $preferences = $user->preferences?->preferences ?? [];
        $screenTimeLimit = (int) ($preferences['daily_screen_time_limit_minutes'] ?? 360);

        $input = [
            'date' => $today->toDateString(),
            'timezone' => config('app.timezone'),
            'check_in' => $this->checkInSnapshot($checkIn),
            'recent_check_ins' => $recentCheckIns->map(
                fn (DailyCheckIn $item): array => [
                    'date' => $item->check_in_date->toDateString(),
                    'mood' => $item->mood_label?->value,
                    'energy' => $item->energy_level,
                    'focus' => $item->focus_level,
                ],
            )->values()->all(),
            'tasks' => [
                'total' => $tasks->count(),
                'completed' => $tasks->filter(
                    fn (Task $task): bool => $task->status === TaskStatus::Completed,
                )->count(),
                'pending' => $pendingTasks->count(),
                'overdue' => $overdueTasks->count(),
                'high_priority_pending' => $highPriorityPending->count(),
                'completed_today' => $completedToday->count(),
                'items' => $pendingTasks->take(50)->map(
                    fn (Task $task): array => [
                        'id' => $task->id,
                        'title' => $task->title,
                        'category' => $task->category?->value,
                        'priority' => $task->priority?->value,
                        'due_at' => $task->due_at?->toIso8601String(),
                    ],
                )->values()->all(),
            ],
            'activities' => [
                'count' => $activities->count(),
                'offline_minutes' => $offlineMinutes,
            ],
            'screen_time' => [
                'total_minutes' => $screenTimeMinutes,
                'limit_minutes' => $screenTimeLimit,
            ],
            'preferences' => [
                'daily_screen_time_limit_minutes' => $screenTimeLimit,
                'preferred_work_duration' => $preferences['preferred_work_duration'] ?? null,
                'preferred_break_duration' => $preferences['preferred_break_duration'] ?? null,
            ],
        ];

        $signals = [
            'has_check_in_today' => $checkIn !== null,
            'energy_level' => $checkIn?->energy_level,
            'focus_level' => $checkIn?->focus_level,
            'mood' => $checkIn?->mood_label?->value,
            'low_energy' => $checkIn?->energy_level !== null && $checkIn->energy_level <= 2,
            'low_focus' => $checkIn?->focus_level !== null && $checkIn->focus_level <= 2,
            'strong_energy' => $checkIn?->energy_level !== null
                && $checkIn->energy_level >= 4
                && ($checkIn->focus_level ?? 0) >= 4,
            'overdue_tasks' => $overdueTasks->count(),
            'high_priority_pending' => $highPriorityPending->count(),
            'pending_tasks' => $pendingTasks->count(),
            'completed_tasks_today' => $completedToday->count(),
            'screen_time_minutes' => $screenTimeMinutes,
            'screen_time_limit_minutes' => $screenTimeLimit,
            'screen_time_over_limit' => $screenTimeMinutes > $screenTimeLimit,
            'offline_minutes' => $offlineMinutes,
        ];

        return [
            'input' => $input,
            'signals' => $signals,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function checkInSnapshot(?DailyCheckIn $checkIn): ?array
    {
        if ($checkIn === null) {
            return null;
        }

        return [
            'id' => $checkIn->id,
            'date' => $checkIn->check_in_date->toDateString(),
            'mood' => $checkIn->mood_label?->value,
            'energy' => $checkIn->energy_level,
            'focus' => $checkIn->focus_level,
        ];
    }
}
