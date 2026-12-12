<?php

namespace App\Services;

use App\Enums\ChallengeStatus;
use App\Enums\MoodType;
use App\Enums\PointsTransactionType;
use App\Enums\TaskStatus;
use App\Http\Resources\DailyCheckInResource;
use App\Http\Resources\RecommendationResource;
use App\Models\Activity;
use App\Models\DailyCheckIn;
use App\Models\Task;
use App\Models\User;
use App\Models\UserChallenge;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Collection as SupportCollection;

class PersonalInsightService
{
    public const DEFAULT_DAYS = 7;

    public const MAX_DAYS = 366;

    private const DEFAULT_SCREEN_TIME_LIMIT = 360;

    private const RECENT_REFLECTION_LIMIT = 5;

    private const RECOMMENDATION_LIMIT = 6;

    public function __construct(
        private readonly PointsService $points,
        private readonly GardenService $garden,
        private readonly RecommendationService $recommendations,
        private readonly PrivacyService $privacy,
    ) {}

    /**
     * Full payload used by the Personal Insight page.
     *
     * @return array<string, mixed>
     */
    public function overviewFor(User $user, CarbonInterface $start, CarbonInterface $end): array
    {
        $range = $this->normaliseRange($start, $end);
        $data = $this->analyticsFor($user, $range);

        $data['reflections'] = $this->reflectionsFor($user, $range);
        $data['recommendations'] = $this->recommendationsFor($user);
        $data['consent'] = $this->privacy->consentStateFor($user);

        return $data;
    }

    /**
     * Calculated facts for the weekly report. No AI interpretation is added
     * here; the assistant explains these numbers separately.
     *
     * @return array<string, mixed>
     */
    public function weeklyReportFor(User $user, ?CarbonInterface $end = null): array
    {
        $endDate = CarbonImmutable::parse(($end ?? today())->toDateString());
        $startDate = $endDate->subDays(self::DEFAULT_DAYS - 1);
        $range = $this->normaliseRange($startDate, $endDate);
        $data = $this->analyticsFor($user, $range);

        return [
            'report' => 'weekly',
            'weekStart' => $range['start']->toDateString(),
            'weekEnd' => $range['end']->toDateString(),
            'range' => $data['range'],
            'stats' => $data['stats'],
            'mood' => $data['mood'],
            'screenTime' => $data['screenTime'],
            'productivity' => $data['productivity'],
            'habits' => $data['habits'],
            'empty' => $data['empty'],
            'consent' => $this->privacy->consentStateFor($user),
            'meta' => $data['meta'],
        ];
    }

    /**
     * Compact, side-effect free trends for the AI context builder. The caller
     * still has to check consent before putting any of these numbers in the
     * model prompt.
     *
     * @return array{
     *     days: int,
     *     mood: array{
     *         averageEnergy: float|null,
     *         averageFocus: float|null,
     *         dominantMood: string|null,
     *         trackedDays: int
     *     },
     *     screen_time: array{
     *         averageMinutes: int|null,
     *         limitMinutes: int,
     *         trackedDays: int,
     *         overLimitDays: int
     *     },
     *     tasks: array{
     *         total: int,
     *         completed: int,
     *         pending: int,
     *         overdue: int,
     *         completionRate: int,
     *         completedInRange: int
     *     },
     *     detox: array{total: int, completed: int, inProgress: int, completedInRange: int},
     *     garden: array{level: int, experience: int, stage: int, progress: int},
     *     points: array{balance: int}
     * }
     */
    public function trendsForAi(User $user, int $days = self::DEFAULT_DAYS): array
    {
        $days = max(2, min(self::MAX_DAYS, $days));
        $end = CarbonImmutable::parse(today()->toDateString());
        $start = $end->subDays($days - 1);
        $data = $this->analyticsFor($user, $this->normaliseRange($start, $end));

        return [
            'days' => $days,
            'mood' => $data['stats']['checkIns'],
            'screen_time' => $data['stats']['screenTime'],
            'tasks' => $data['stats']['tasks'],
            'detox' => $data['stats']['challenges'],
            'garden' => $data['stats']['garden'],
            'points' => $data['stats']['points'],
        ];
    }

    /**
     * @param  array{
     *     start: CarbonImmutable,
     *     end: CarbonImmutable,
     *     days: int,
     *     previousStart: CarbonImmutable,
     *     previousEnd: CarbonImmutable
     * }  $range
     * @return array<string, mixed>
     */
    private function analyticsFor(User $user, array $range): array
    {
        $start = $range['start'];
        $end = $range['end'];
        $days = $range['days'];

        $checkIns = $this->checkInsFor($user, $start, $end);
        $previousCheckIns = $this->checkInsFor($user, $range['previousStart'], $range['previousEnd']);
        $screenTotals = $this->screenTimeTotalsFor($user, $start, $end);
        $previousScreenTotals = $this->screenTimeTotalsFor(
            $user,
            $range['previousStart'],
            $range['previousEnd'],
        );

        $tasks = $user->tasks()->get();
        $completedTasks = $tasks->filter(
            fn (Task $task): bool => $this->taskStatus($task) === TaskStatus::Completed,
        );
        $pendingTasks = $tasks->filter(
            fn (Task $task): bool => $this->taskStatus($task) === TaskStatus::Pending,
        );
        $overdueTasks = $pendingTasks->filter(function (Task $task): bool {
            $dueAt = $this->dateOf($task, 'due_at');

            return $dueAt !== null && $dueAt->lt(now());
        });
        $completedInRange = $tasks->filter(function (Task $task) use ($start, $end): bool {
            $completedAt = $this->dateOf($task, 'completed_at');

            return $completedAt !== null && $completedAt->between($start, $end->endOfDay());
        });
        $completedPreviousPeriod = $user->tasks()
            ->whereNotNull('completed_at')
            ->whereBetween('completed_at', [$range['previousStart'], $range['previousEnd']->endOfDay()])
            ->count();

        $activities = $user->activities()
            ->whereBetween('started_at', [$start, $end->endOfDay()])
            ->get();
        $challenges = $user->userChallenges()->get();
        $completedChallenges = $challenges->filter(
            fn (UserChallenge $challenge): bool => $challenge->status === ChallengeStatus::Completed->value,
        );
        $inProgressChallenges = $challenges->filter(
            fn (UserChallenge $challenge): bool => $challenge->status === ChallengeStatus::InProgress->value,
        );
        $completedChallengesInRange = $completedChallenges->filter(function (UserChallenge $challenge) use ($start, $end): bool {
            $completedAt = $this->dateOf($challenge, 'completed_at');

            return $completedAt !== null && $completedAt->between($start, $end->endOfDay());
        });

        $limitMinutes = $this->screenTimeLimitFor($user);
        $pointsSummary = $this->points->summaryFor($user);
        $pointsEarnedInRange = (int) $user->pointsTransactions()
            ->where('transaction_type', PointsTransactionType::Earn->value)
            ->whereBetween('created_at', [$start, $end->endOfDay()])
            ->sum('amount');

        $gardenModel = $user->userGarden;
        $experience = $gardenModel !== null
            ? (int) $gardenModel->getAttribute('experience')
            : 0;
        $gardenProgress = $this->garden->progressFor($experience);

        $energyValues = [];
        $focusValues = [];
        foreach ($checkIns as $checkIn) {
            if ($checkIn->energy_level !== null) {
                $energyValues[] = (int) $checkIn->energy_level;
            }

            if ($checkIn->focus_level !== null) {
                $focusValues[] = (int) $checkIn->focus_level;
            }
        }

        $previousEnergyValues = [];
        $previousFocusValues = [];
        foreach ($previousCheckIns as $checkIn) {
            if ($checkIn->energy_level !== null) {
                $previousEnergyValues[] = (int) $checkIn->energy_level;
            }

            if ($checkIn->focus_level !== null) {
                $previousFocusValues[] = (int) $checkIn->focus_level;
            }
        }

        $averageEnergy = $this->average($energyValues);
        $averageFocus = $this->average($focusValues);
        $dominantMood = $this->dominantMood($checkIns);
        $energyChange = $this->percentChange($averageEnergy, $this->average($previousEnergyValues));
        $focusChange = $this->percentChange($averageFocus, $this->average($previousFocusValues));

        $screenTotal = (int) $screenTotals->sum();
        $trackedDays = $screenTotals->count();
        $averageScreenMinutes = $trackedDays > 0
            ? (int) round($screenTotal / $trackedDays)
            : null;
        $previousScreenTotal = (int) $previousScreenTotals->sum();
        $previousTrackedDays = $previousScreenTotals->count();
        $previousAverageScreenMinutes = $previousTrackedDays > 0
            ? (int) round($previousScreenTotal / $previousTrackedDays)
            : null;
        $overLimitDays = $screenTotals->filter(
            fn (int $minutes): bool => $minutes > $limitMinutes,
        )->count();

        $completedByDate = $this->countCompletedTasksByDate($completedInRange);
        $activitiesByDate = $this->countActivitiesByDate($activities);
        $offlineMinutesByDate = $this->offlineMinutesByDate($activities);

        $moodSeries = [];
        $screenTimeSeries = [];
        $productivitySeries = [];

        for ($index = 0; $index < $days; $index++) {
            $date = $start->addDays($index);
            $key = $date->toDateString();
            $label = $this->labelFor($date, $days);
            $checkIn = $checkIns->get($key);

            $moodSeries[] = [
                'date' => $key,
                'label' => $label,
                'mood' => $checkIn !== null ? $this->moodLabel($checkIn) : null,
                'energy' => $checkIn?->energy_level,
                'focus' => $checkIn?->focus_level,
                'hasCheckIn' => $checkIn !== null,
            ];

            $screenTimeSeries[] = [
                'date' => $key,
                'label' => $label,
                'minutes' => $screenTotals->get($key),
                'hasData' => $screenTotals->has($key),
            ];

            $productivitySeries[] = [
                'date' => $key,
                'label' => $label,
                'completedTasks' => $completedByDate[$key] ?? 0,
                'activities' => $activitiesByDate[$key] ?? 0,
                'offlineMinutes' => $offlineMinutesByDate[$key] ?? 0,
            ];
        }

        $hasProductivityData = $completedInRange->isNotEmpty() || $activities->isNotEmpty();
        $hasChallengeData = $completedChallengesInRange->isNotEmpty();
        $hasAnyData = $checkIns->isNotEmpty()
            || $screenTotals->isNotEmpty()
            || $hasProductivityData
            || $hasChallengeData;

        return [
            'range' => [
                'startDate' => $start->toDateString(),
                'endDate' => $end->toDateString(),
                'days' => $days,
                'label' => $this->formatDate($start, 'd M')
                    .' – '.$this->formatDate($end, 'd M Y'),
                'previousStartDate' => $range['previousStart']->toDateString(),
                'previousEndDate' => $range['previousEnd']->toDateString(),
            ],
            'stats' => [
                'tasks' => [
                    'total' => $tasks->count(),
                    'completed' => $completedTasks->count(),
                    'pending' => $pendingTasks->count(),
                    'overdue' => $overdueTasks->count(),
                    'completionRate' => $this->percent($completedTasks->count(), $tasks->count()),
                    'completedInRange' => $completedInRange->count(),
                    'completedPreviousPeriod' => $completedPreviousPeriod,
                    'changePercent' => $this->percentChange(
                        (float) $completedInRange->count(),
                        (float) $completedPreviousPeriod,
                    ),
                ],
                'screenTime' => [
                    'totalMinutes' => $screenTotal,
                    'averageMinutes' => $averageScreenMinutes,
                    'limitMinutes' => $limitMinutes,
                    'trackedDays' => $trackedDays,
                    'overLimitDays' => $overLimitDays,
                    'previousAverageMinutes' => $previousAverageScreenMinutes,
                    'changePercent' => $this->percentChange(
                        $averageScreenMinutes !== null ? (float) $averageScreenMinutes : null,
                        $previousAverageScreenMinutes !== null ? (float) $previousAverageScreenMinutes : null,
                    ),
                ],
                'checkIns' => [
                    'totalInRange' => $checkIns->count(),
                    'trackedDays' => $checkIns->count(),
                    'averageEnergy' => $averageEnergy,
                    'averageFocus' => $averageFocus,
                    'dominantMood' => $dominantMood,
                    'energyChangePercent' => $energyChange,
                    'focusChangePercent' => $focusChange,
                    'trend' => $this->trendDirection($energyChange),
                ],
                'challenges' => [
                    'total' => $challenges->count(),
                    'completed' => $completedChallenges->count(),
                    'inProgress' => $inProgressChallenges->count(),
                    'completionRate' => $this->percent($completedChallenges->count(), $challenges->count()),
                    'completedInRange' => $completedChallengesInRange->count(),
                ],
                'points' => [
                    'balance' => (int) $pointsSummary['balance'],
                    'earned' => (int) $pointsSummary['earned'],
                    'spent' => (int) $pointsSummary['spent'],
                    'earnedInRange' => $pointsEarnedInRange,
                ],
                'garden' => [
                    'hasGarden' => $gardenModel !== null,
                    'level' => $gardenModel !== null
                        ? (int) $gardenModel->getAttribute('level')
                        : 1,
                    'experience' => $experience,
                    'stage' => $gardenProgress['stage'],
                    'target' => $gardenProgress['target'],
                    'progress' => $gardenProgress['progress'],
                ],
            ],
            'mood' => [
                'series' => $moodSeries,
                'summary' => [
                    'totalCheckIns' => $checkIns->count(),
                    'averageEnergy' => $averageEnergy,
                    'averageFocus' => $averageFocus,
                    'dominantMood' => $dominantMood,
                    'energyChangePercent' => $energyChange,
                    'focusChangePercent' => $focusChange,
                    'trend' => $this->trendDirection($energyChange),
                    'hasData' => $checkIns->isNotEmpty(),
                ],
            ],
            'screenTime' => [
                'series' => $screenTimeSeries,
                'summary' => [
                    'totalMinutes' => $screenTotal,
                    'averageMinutes' => $averageScreenMinutes,
                    'limitMinutes' => $limitMinutes,
                    'trackedDays' => $trackedDays,
                    'overLimitDays' => $overLimitDays,
                    'previousAverageMinutes' => $previousAverageScreenMinutes,
                    'changePercent' => $this->percentChange(
                        $averageScreenMinutes !== null ? (float) $averageScreenMinutes : null,
                        $previousAverageScreenMinutes !== null ? (float) $previousAverageScreenMinutes : null,
                    ),
                    'hasData' => $screenTotals->isNotEmpty(),
                ],
            ],
            'productivity' => [
                'series' => $productivitySeries,
                'summary' => [
                    'completedTasks' => $completedInRange->count(),
                    'completedPreviousPeriod' => $completedPreviousPeriod,
                    'changePercent' => $this->percentChange(
                        (float) $completedInRange->count(),
                        (float) $completedPreviousPeriod,
                    ),
                    'pendingTasks' => $pendingTasks->count(),
                    'overdueTasks' => $overdueTasks->count(),
                    'activityCount' => $activities->count(),
                    'offlineMinutes' => (int) $activities->sum(
                        fn (Activity $activity): int => $activity->is_offline
                            ? (int) ($activity->duration_minutes ?? 0)
                            : 0,
                    ),
                    'hasData' => $hasProductivityData,
                ],
            ],
            'habits' => $this->habitsFor(
                $checkIns->count(),
                $completedByDate,
                $activities,
                $screenTotals,
                $limitMinutes,
                $days,
            ),
            'empty' => [
                'hasAnyData' => $hasAnyData,
                'hasCheckInData' => $checkIns->isNotEmpty(),
                'hasScreenTimeData' => $screenTotals->isNotEmpty(),
                'hasProductivityData' => $hasProductivityData,
                'hasChallengeData' => $hasChallengeData,
                'insufficientHistory' => $checkIns->count() < 2 && $trackedDays < 2,
                'message' => $hasAnyData
                    ? null
                    : 'Belum ada data pada rentang ini. Catat check-in, screen time, atau tugas untuk melihat insight.',
            ],
            'meta' => [
                'timezone' => (string) config('app.timezone'),
                'generatedAt' => now()->toIso8601String(),
            ],
        ];
    }

    /**
     * @return Collection<string, DailyCheckIn>
     */
    private function checkInsFor(User $user, CarbonImmutable $start, CarbonImmutable $end): Collection
    {
        return $user->dailyCheckIns()
            ->whereDate('check_in_date', '>=', $start->toDateString())
            ->whereDate('check_in_date', '<=', $end->toDateString())
            ->orderBy('check_in_date')
            ->get()
            ->keyBy(function (DailyCheckIn $checkIn): string {
                $date = $this->dateOf($checkIn, 'check_in_date');

                return $date?->toDateString() ?? '';
            });
    }

    /**
     * @return SupportCollection<string, int>
     */
    private function screenTimeTotalsFor(
        User $user,
        CarbonImmutable $start,
        CarbonImmutable $end,
    ): SupportCollection {
        $entries = $user->screenTimeEntries()
            ->whereDate('recorded_date', '>=', $start->toDateString())
            ->whereDate('recorded_date', '<=', $end->toDateString())
            ->get();

        /** @var array<string, int> $totals */
        $totals = [];

        foreach ($entries as $entry) {
            $date = $this->dateOf($entry, 'recorded_date')?->toDateString();

            if ($date === null) {
                continue;
            }

            $totals[$date] = ($totals[$date] ?? 0) + (int) $entry->total_duration_minutes;
        }

        return collect($totals);
    }

    /**
     * @param  Collection<string, DailyCheckIn>  $checkIns
     */
    private function dominantMood(Collection $checkIns): ?string
    {
        $moods = $checkIns
            ->map(fn (DailyCheckIn $checkIn): ?string => $this->moodLabel($checkIn))
            ->filter(fn (?string $mood): bool => $mood !== null && $mood !== '')
            ->countBy()
            ->sortDesc();

        $first = $moods->keys()->first();

        return is_string($first) ? $first : null;
    }

    /**
     * @param  Collection<int, Task>  $tasks
     * @return array<string, int>
     */
    private function countCompletedTasksByDate(Collection $tasks): array
    {
        /** @var array<string, int> $counts */
        $counts = [];

        foreach ($tasks as $task) {
            $date = $this->dateOf($task, 'completed_at')?->toDateString();

            if ($date === null) {
                continue;
            }

            $counts[$date] = ($counts[$date] ?? 0) + 1;
        }

        return $counts;
    }

    /**
     * @param  Collection<int, Activity>  $activities
     * @return array<string, int>
     */
    private function countActivitiesByDate(Collection $activities): array
    {
        /** @var array<string, int> $counts */
        $counts = [];

        foreach ($activities as $activity) {
            $date = $this->dateOf($activity, 'started_at')?->toDateString();

            if ($date === null) {
                continue;
            }

            $counts[$date] = ($counts[$date] ?? 0) + 1;
        }

        return $counts;
    }

    /**
     * @param  Collection<int, Activity>  $activities
     * @return array<string, int>
     */
    private function offlineMinutesByDate(Collection $activities): array
    {
        /** @var array<string, int> $sums */
        $sums = [];

        foreach ($activities as $activity) {
            if (! $activity->is_offline) {
                continue;
            }

            $date = $this->dateOf($activity, 'started_at')?->toDateString();

            if ($date === null) {
                continue;
            }

            $sums[$date] = ($sums[$date] ?? 0) + (int) ($activity->duration_minutes ?? 0);
        }

        return $sums;
    }

    /**
     * @param  array<string, int>  $completedByDate
     * @param  SupportCollection<string, int>  $screenTotals
     * @param  Collection<int, Activity>  $activities
     * @return list<array{title: string, progress: int, change: string, color: string}>
     */
    private function habitsFor(
        int $checkInDays,
        array $completedByDate,
        Collection $activities,
        SupportCollection $screenTotals,
        int $limitMinutes,
        int $days,
    ): array {
        $taskDays = count($completedByDate);
        $offlineDays = $activities
            ->filter(fn (Activity $activity): bool => $activity->is_offline)
            ->map(fn (Activity $activity): ?string => $this->dateOf($activity, 'started_at')?->toDateString())
            ->filter(fn (?string $date): bool => $date !== null)
            ->unique()
            ->count();
        $trackedDays = $screenTotals->count();
        $underLimitDays = $screenTotals->filter(
            fn (int $minutes): bool => $minutes <= $limitMinutes,
        )->count();

        return [
            [
                'title' => 'Check-in mood harian',
                'progress' => $this->percent($checkInDays, $days),
                'change' => "{$checkInDays}/{$days} hari",
                'color' => 'sage',
            ],
            [
                'title' => 'Tugas diselesaikan',
                'progress' => $this->percent($taskDays, $days),
                'change' => "{$taskDays}/{$days} hari",
                'color' => 'olive',
            ],
            [
                'title' => 'Aktivitas offline',
                'progress' => $this->percent($offlineDays, $days),
                'change' => "{$offlineDays}/{$days} hari",
                'color' => 'moss',
            ],
            [
                'title' => 'Screen time di bawah batas',
                'progress' => $this->percent($underLimitDays, $trackedDays),
                'change' => $trackedDays > 0
                    ? "{$underLimitDays}/{$trackedDays} hari"
                    : 'Belum ada data',
                'color' => 'forest',
            ],
        ];
    }

    /**
     * @param  array{
     *     start: CarbonImmutable,
     *     end: CarbonImmutable,
     *     days: int,
     *     previousStart: CarbonImmutable,
     *     previousEnd: CarbonImmutable
     * }  $range
     * @return list<array<string, mixed>>
     */
    private function reflectionsFor(User $user, array $range): array
    {
        $reflections = $user->dailyCheckIns()
            ->whereDate('check_in_date', '>=', $range['start']->toDateString())
            ->whereDate('check_in_date', '<=', $range['end']->toDateString())
            ->orderByDesc('check_in_date')
            ->limit(self::RECENT_REFLECTION_LIMIT)
            ->get()
            ->map(fn (DailyCheckIn $checkIn): array => (new DailyCheckInResource($checkIn))->resolve())
            ->all();

        return array_values($reflections);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function recommendationsFor(User $user): array
    {
        return array_values(array_slice(
            RecommendationResource::collection(
                $this->recommendations->generate($user),
            )->resolve(),
            0,
            self::RECOMMENDATION_LIMIT,
        ));
    }

    /**
     * @return array{
     *     start: CarbonImmutable,
     *     end: CarbonImmutable,
     *     days: int,
     *     previousStart: CarbonImmutable,
     *     previousEnd: CarbonImmutable
     * }
     */
    private function normaliseRange(CarbonInterface $start, CarbonInterface $end): array
    {
        $startDate = CarbonImmutable::parse($start->toDateString())->startOfDay();
        $endDate = CarbonImmutable::parse($end->toDateString())->startOfDay();

        if ($startDate->greaterThan($endDate)) {
            [$startDate, $endDate] = [$endDate, $startDate];
        }

        $days = (int) $startDate->diffInDays($endDate) + 1;
        $previousEnd = $startDate->subDay();
        $previousStart = $previousEnd->subDays($days - 1);

        return [
            'start' => $startDate,
            'end' => $endDate,
            'days' => $days,
            'previousStart' => $previousStart,
            'previousEnd' => $previousEnd,
        ];
    }

    /**
     * @param  list<int|float>  $values
     */
    private function average(array $values): ?float
    {
        if ($values === []) {
            return null;
        }

        return round(array_sum($values) / count($values), 1);
    }

    private function percent(int $part, int $whole): int
    {
        return $whole > 0 ? (int) round(($part / $whole) * 100) : 0;
    }

    private function percentChange(?float $current, ?float $previous): ?int
    {
        if ($current === null || $previous === null || $previous <= 0.0) {
            return null;
        }

        return (int) round((($current - $previous) / $previous) * 100);
    }

    private function trendDirection(?int $change): string
    {
        if ($change === null) {
            return 'insufficient';
        }

        if ($change > 0) {
            return 'up';
        }

        if ($change < 0) {
            return 'down';
        }

        return 'flat';
    }

    private function labelFor(CarbonImmutable $date, int $days): string
    {
        return $this->formatDate($date, $days <= 10 ? 'D' : 'd/m');
    }

    private function formatDate(CarbonImmutable $date, string $format): string
    {
        $localized = $date->locale('id');

        if (! $localized instanceof CarbonImmutable) {
            $localized = $date;
        }

        return $localized->translatedFormat($format);
    }

    private function dateOf(Model $model, string $attribute): ?CarbonImmutable
    {
        $value = $model->getAttribute($attribute);

        if ($value instanceof \DateTimeInterface) {
            return CarbonImmutable::instance($value);
        }

        if (is_string($value) && $value !== '') {
            return CarbonImmutable::parse($value);
        }

        return null;
    }

    private function moodLabel(DailyCheckIn $checkIn): ?string
    {
        $value = $checkIn->getAttribute('mood_label');

        if ($value instanceof MoodType) {
            return $value->value;
        }

        return is_string($value) ? $value : null;
    }

    private function taskStatus(Task $task): ?TaskStatus
    {
        $value = $task->getAttribute('status');

        if ($value instanceof TaskStatus) {
            return $value;
        }

        return is_string($value) ? TaskStatus::tryFrom($value) : null;
    }

    private function screenTimeLimitFor(User $user): int
    {
        return (int) data_get(
            $user->preferences?->preferences,
            'daily_screen_time_limit_minutes',
            self::DEFAULT_SCREEN_TIME_LIMIT,
        );
    }
}
