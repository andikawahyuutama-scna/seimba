<?php

namespace App\Services;

use App\Enums\TaskStatus;
use App\Http\Resources\DailyCheckInResource;
use App\Http\Resources\RecommendationResource;
use App\Http\Resources\TaskResource;
use App\Models\DailyCheckIn;
use App\Models\Task;
use App\Models\User;
use App\Models\UserChallenge;
use Illuminate\Support\Collection;

class DashboardService
{
    public function __construct(
        private readonly RecommendationService $recommendations,
        private readonly ScreenTimeService $screenTime,
        private readonly PointsService $points,
        private readonly GardenService $garden,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function dataFor(User $user): array
    {
        $today = today();

        $totalTasks = $user->tasks()->count();
        $completedTasks = $user->tasks()
            ->where('status', TaskStatus::Completed->value)
            ->count();
        $taskProgress = $totalTasks > 0
            ? (int) round(($completedTasks / $totalTasks) * 100)
            : 0;

        $latestTasks = $user->tasks()
            ->latest()
            ->take(3)
            ->get();

        $pendingTasks = $user->tasks()
            ->where('status', TaskStatus::Pending->value)
            ->latest()
            ->get();

        $todayCheckIn = $user->dailyCheckIns()
            ->whereDate('check_in_date', $today->toDateString())
            ->first();

        $screenTime = $this->screenTime->summaryForDate($user, $today);
        $garden = $this->gardenSummary($user);
        $userChallenges = $this->challengeSummary($user);
        $challengesCompleted = $userChallenges
            ->filter(fn (array $challenge): bool => $challenge['status'] === 'completed')
            ->count();

        $activitySummary = [
            [
                'key' => 'tasks',
                'title' => 'Smart Task Planner',
                'value' => "{$completedTasks} / {$totalTasks}",
                'note' => "{$taskProgress}% tugas selesai",
                'progress' => $taskProgress,
            ],
            [
                'key' => 'mood',
                'title' => 'Mood & Energy',
                'value' => $todayCheckIn !== null
                    ? "E{$todayCheckIn->energy_level} F{$todayCheckIn->focus_level}"
                    : 'Belum check-in',
                'note' => $todayCheckIn?->mood_label?->value ?? 'Catat kondisi hari ini',
                'progress' => $todayCheckIn !== null
                    ? (int) round((($todayCheckIn->energy_level + $todayCheckIn->focus_level) / 10) * 100)
                    : 0,
            ],
            [
                'key' => 'detox',
                'title' => 'Digital Detox Quest',
                'value' => "{$challengesCompleted} / {$userChallenges->count()}",
                'note' => "{$garden['points']} poin tersedia",
                'progress' => $userChallenges->count() > 0
                    ? (int) round(($challengesCompleted / $userChallenges->count()) * 100)
                    : 0,
            ],
            [
                'key' => 'garden',
                'title' => "Tahap {$garden['stage']} • SEIMBA Garden",
                'value' => "{$garden['progress']}%",
                'note' => "{$garden['points']} poin tersedia",
                'progress' => $garden['progress'],
            ],
        ];

        $recommendations = $this->recommendations->generate($user);

        $data = [
            'userName' => $user->name,
            'totalTasks' => $totalTasks,
            'completedTasks' => $completedTasks,
            'pendingTasks' => TaskResource::collection($pendingTasks)->resolve(),
            'latestTasks' => TaskResource::collection($latestTasks)->resolve(),
            'todayCheckIn' => $todayCheckIn
                ? (new DailyCheckInResource($todayCheckIn))->resolve()
                : null,
            'screenTime' => $screenTime,
            'recommendations' => RecommendationResource::collection($recommendations)->resolve(),
            'challenges' => $userChallenges->values()->all(),
            'garden' => $garden,
            'habits' => $this->habitSummary($user),
            'activitySummary' => $activitySummary,
        ];

        return $data + ['dashboardData' => $data];
    }

    /**
     * @return array{
     *     points: int,
     *     growthPoints: int,
     *     plantedItems: list<string>,
     *     isWilted: bool,
     *     lastActivityAt: string|null,
     *     stage: int,
     *     target: int,
     *     progress: int
     * }
     */
    private function gardenSummary(User $user): array
    {
        $garden = $user->userGarden;
        $growthPoints = max(0, (int) ($garden?->experience ?? 0));
        $plantedItems = array_values(array_filter(
            (array) data_get($garden?->garden_state, 'planted_items', []),
            static fn (mixed $item): bool => is_string($item) && $item !== '',
        ));

        $progress = $this->garden->progressFor($growthPoints);
        $lastActivityAt = $garden === null
            ? null
            : $this->garden->lastActivityAtFor($garden);

        return [
            'points' => max(0, $this->points->balanceFor($user)),
            'growthPoints' => $growthPoints,
            'plantedItems' => $plantedItems,
            'isWilted' => $this->garden->isWilted($garden, $lastActivityAt),
            'lastActivityAt' => $lastActivityAt?->toIso8601String(),
            'stage' => $progress['stage'],
            'target' => $progress['target'],
            'progress' => $progress['progress'],
        ];
    }

    /**
     * @return Collection<int, mixed>
     */
    private function challengeSummary(User $user): Collection
    {
        return $user->userChallenges()
            ->with('challenge')
            ->latest()
            ->get()
            ->map(fn (UserChallenge $userChallenge): array => [
                'id' => $userChallenge->id,
                'challengeId' => $userChallenge->challenge_id,
                'title' => $userChallenge->challenge?->title ?? 'Tantangan',
                'description' => $userChallenge->challenge?->description,
                'completedSessions' => (int) $userChallenge->progress_value,
                'targetSessions' => max(
                    1,
                    (int) ($userChallenge->target_sessions
                        ?? $userChallenge->challenge?->target_value
                        ?? 1),
                ),
                'rewardPoints' => (int) ($userChallenge->challenge?->points_reward ?? 0),
                'durationMinutes' => (int) ($userChallenge->duration_minutes ?? 0),
                'status' => $userChallenge->status,
            ]);
    }

    /**
     * @return list<array{title: string, days: int}>
     */
    private function habitSummary(User $user): array
    {
        $start = today()->subDays(6)->startOfDay();
        $end = today()->endOfDay();

        $checkInDays = $user->dailyCheckIns()
            ->whereDate('check_in_date', '>=', $start->toDateString())
            ->whereDate('check_in_date', '<=', $end->toDateString())
            ->get()
            ->map(fn (DailyCheckIn $checkIn): string => $checkIn->check_in_date->toDateString())
            ->unique()
            ->count();

        $completedTaskDays = $user->tasks()
            ->whereNotNull('completed_at')
            ->whereBetween('completed_at', [$start, $end])
            ->get()
            ->map(fn (Task $task): string => $task->completed_at->toDateString())
            ->unique()
            ->count();

        $offlineActivityDays = $user->activities()
            ->where('is_offline', true)
            ->whereBetween('started_at', [$start, $end])
            ->get()
            ->map(fn ($activity): string => $activity->started_at->toDateString())
            ->unique()
            ->count();

        return [
            ['title' => 'Check-in mood harian', 'days' => $checkInDays],
            ['title' => 'Tugas diselesaikan', 'days' => $completedTaskDays],
            ['title' => 'Aktivitas offline', 'days' => $offlineActivityDays],
        ];
    }
}
