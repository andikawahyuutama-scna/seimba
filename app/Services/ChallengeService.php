<?php

namespace App\Services;

use App\Enums\ChallengeStatus;
use App\Models\Challenge;
use App\Models\User;
use App\Models\UserChallenge;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ChallengeService
{
    private const DAILY_STEPS_TARGET = 8000;

    private const DEFAULT_SCREEN_TIME_LIMIT = 360;

    public function __construct(private readonly PointsService $points) {}

    /**
     * Build every prop required by the Digital Detox page.
     *
     * @return array<string, mixed>
     */
    public function pageData(User $user): array
    {
        $this->expireOverdue($user);

        $challenges = Challenge::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get();

        $participations = $user->userChallenges()
            ->whereIn('challenge_id', $challenges->pluck('id'))
            ->get()
            ->keyBy('challenge_id');

        $items = $challenges
            ->map(function (Challenge $challenge) use ($participations): array {
                $participation = $participations->get($challenge->id);
                $target = $this->targetFor($challenge, $participation);
                $progress = (int) ($participation?->progress_value ?? 0);
                $completed = $this->isCompleted($challenge, $participation);

                return [
                    'id' => $challenge->id,
                    'userChallengeId' => $participation?->id,
                    'title' => $challenge->title,
                    'description' => $challenge->description ?? '',
                    'category' => $challenge->category,
                    'difficulty' => $challenge->difficulty,
                    'durationMinutes' => $this->durationFor($challenge, $participation),
                    'targetSessions' => $target,
                    'completedSessions' => min($progress, $target),
                    'rewardPoints' => (int) $challenge->points_reward,
                    'icon' => $this->iconFor($challenge->category),
                    'status' => $completed
                        ? ChallengeStatus::Completed->value
                        : ($participation?->status ?? ChallengeStatus::InProgress->value),
                    'started' => $participation !== null,
                    'startedAt' => $participation?->started_at?->toIso8601String(),
                    'completedAt' => $participation?->completed_at?->toIso8601String(),
                ];
            })
            ->values();

        $completedCount = $items
            ->filter(fn (array $item): bool => $item['status'] === ChallengeStatus::Completed->value)
            ->count();

        $pointsSummary = $this->points->summaryFor($user);

        return [
            'challenges' => $items->all(),
            'history' => $this->historyFor($user),
            'points' => $pointsSummary['balance'],
            'pointsSummary' => $pointsSummary,
            'completedCount' => $completedCount,
            'totalCount' => $items->count(),
            'weeklyRewardPoints' => $this->weeklyRewardPoints($user),
            'streakDays' => $this->streakDays($user),
            'screenTimeLimitMinutes' => $this->screenTimeLimitFor($user),
            'dailyStepsTarget' => self::DAILY_STEPS_TARGET,
            'timezone' => config('app.timezone'),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function start(User $user, Challenge $challenge, array $data = []): UserChallenge
    {
        if (! $this->isAvailable($challenge)) {
            throw ValidationException::withMessages([
                'challenge' => 'Tantangan ini sedang tidak tersedia.',
            ]);
        }

        return DB::transaction(function () use ($user, $challenge, $data): UserChallenge {
            $participation = $user->userChallenges()
                ->where('challenge_id', $challenge->id)
                ->lockForUpdate()
                ->first();

            if ($participation === null) {
                return $user->userChallenges()->create([
                    'challenge_id' => $challenge->id,
                    'status' => ChallengeStatus::InProgress->value,
                    'progress_value' => 0,
                    'target_sessions' => (int) ($data['target_sessions'] ?? $challenge->target_value ?? 1),
                    'duration_minutes' => (int) ($data['duration_minutes'] ?? $this->defaultDuration($challenge)),
                    'started_at' => now(),
                ])->load('challenge');
            }

            if ($participation->status !== ChallengeStatus::Completed->value) {
                $participation->fill([
                    'target_sessions' => (int) ($data['target_sessions'] ?? $participation->target_sessions ?? $challenge->target_value ?? 1),
                    'duration_minutes' => (int) ($data['duration_minutes'] ?? $participation->duration_minutes ?? $this->defaultDuration($challenge)),
                ])->save();
            }

            return $participation->refresh()->load('challenge');
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateTarget(UserChallenge $participation, array $data): UserChallenge
    {
        return DB::transaction(function () use ($participation, $data): UserChallenge {
            $locked = $this->lock($participation);

            if ($locked->status === ChallengeStatus::Completed->value) {
                throw ValidationException::withMessages([
                    'challenge' => 'Tantangan yang sudah selesai tidak dapat diubah targetnya.',
                ]);
            }

            if ($locked->status === ChallengeStatus::Failed->value) {
                throw ValidationException::withMessages([
                    'challenge' => 'Tantangan ini sudah berakhir dan tidak dapat diubah.',
                ]);
            }

            $locked->fill([
                'target_sessions' => array_key_exists('target_sessions', $data)
                    ? (int) $data['target_sessions']
                    : $locked->target_sessions,
                'duration_minutes' => array_key_exists('duration_minutes', $data)
                    ? (int) $data['duration_minutes']
                    : $locked->duration_minutes,
            ])->save();

            return $this->finaliseIfTargetReached($locked);
        });
    }

    public function recordProgress(UserChallenge $participation, ?int $progressValue = null): UserChallenge
    {
        return DB::transaction(function () use ($participation, $progressValue): UserChallenge {
            $locked = $this->lock($participation);

            if ($locked->status === ChallengeStatus::Completed->value) {
                return $locked;
            }

            if ($locked->status === ChallengeStatus::Failed->value) {
                throw ValidationException::withMessages([
                    'progress' => 'Tantangan ini sudah berakhir.',
                ]);
            }

            $target = $this->targetFor($locked->challenge, $locked);
            $next = $progressValue !== null
                ? $progressValue
                : (int) $locked->progress_value + 1;

            $locked->progress_value = max(0, min($next, $target));
            $locked->save();

            return $this->finaliseIfTargetReached($locked);
        });
    }

    public function complete(UserChallenge $participation): UserChallenge
    {
        return DB::transaction(function () use ($participation): UserChallenge {
            $locked = $this->lock($participation);

            if ($locked->status === ChallengeStatus::Completed->value) {
                return $locked;
            }

            if ($locked->status === ChallengeStatus::Failed->value) {
                throw ValidationException::withMessages([
                    'progress' => 'Tantangan ini sudah berakhir.',
                ]);
            }

            $target = $this->targetFor($locked->challenge, $locked);

            if ((int) $locked->progress_value < $target) {
                throw ValidationException::withMessages([
                    'progress' => 'Selesaikan seluruh target sesi terlebih dahulu.',
                ]);
            }

            return $this->finalise($locked);
        });
    }

    /**
     * A challenge that is past its end date can no longer be progressed, so
     * in-progress participations are closed as failed the next time the user
     * opens the page.
     */
    private function expireOverdue(User $user): void
    {
        $now = now();

        $expiredIds = $user->userChallenges()
            ->with('challenge')
            ->where('status', ChallengeStatus::InProgress->value)
            ->get()
            ->filter(fn (UserChallenge $participation): bool => $participation->challenge?->ends_at !== null
                && $participation->challenge->ends_at->isBefore($now))
            ->pluck('id');

        if ($expiredIds->isEmpty()) {
            return;
        }

        UserChallenge::query()
            ->whereIn('id', $expiredIds)
            ->update(['status' => ChallengeStatus::Failed->value]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function historyFor(User $user): array
    {
        return array_values($user->userChallenges()
            ->with('challenge')
            ->where('status', ChallengeStatus::Completed->value)
            ->whereNotNull('completed_at')
            ->orderByDesc('completed_at')
            ->limit(20)
            ->get()
            ->map(fn (UserChallenge $participation): array => [
                'id' => $participation->id,
                'challengeTitle' => $participation->challenge?->title ?? 'Tantangan',
                'timeLabel' => $this->timeLabel($participation->completed_at),
                'points' => (int) ($participation->challenge?->points_reward ?? 0),
            ])
            ->values()
            ->all());
    }

    private function finaliseIfTargetReached(UserChallenge $participation): UserChallenge
    {
        $target = $this->targetFor($participation->challenge, $participation);

        if ((int) $participation->progress_value >= $target) {
            return $this->finalise($participation, $target);
        }

        return $participation->refresh()->load('challenge');
    }

    private function finalise(UserChallenge $participation, ?int $target = null): UserChallenge
    {
        $target ??= $this->targetFor($participation->challenge, $participation);

        $participation->fill([
            'status' => ChallengeStatus::Completed->value,
            'progress_value' => max((int) $participation->progress_value, $target),
            'completed_at' => $participation->completed_at ?? now(),
        ])->save();

        $participation->loadMissing('challenge');
        $challenge = $participation->challenge;

        if ($challenge !== null && (int) $challenge->points_reward > 0) {
            $this->points->award(
                $participation->user,
                (int) $challenge->points_reward,
                'challenge',
                $participation->id,
                "Reward tantangan: {$challenge->title}",
                ['challenge_id' => $challenge->id],
            );
        }

        return $participation->refresh()->load('challenge');
    }

    private function lock(UserChallenge $participation): UserChallenge
    {
        return UserChallenge::query()
            ->with('challenge')
            ->whereKey($participation->getKey())
            ->lockForUpdate()
            ->firstOrFail();
    }

    private function targetFor(Challenge $challenge, ?UserChallenge $participation = null): int
    {
        $target = $participation?->target_sessions ?? $challenge->target_value ?? 1;

        return max(1, (int) $target);
    }

    private function durationFor(Challenge $challenge, ?UserChallenge $participation = null): int
    {
        $duration = $participation?->duration_minutes;

        return max(1, (int) ($duration ?? $this->defaultDuration($challenge)));
    }

    private function defaultDuration(Challenge $challenge): int
    {
        return match ($challenge->category) {
            'break' => 10,
            'reading' => 15,
            'outdoor' => 30,
            'focus' => 25,
            'notification' => 45,
            'sleep' => 60,
            default => 15,
        };
    }

    private function iconFor(?string $category): string
    {
        return match ($category) {
            'break' => 'cup',
            'reading' => 'book',
            'outdoor' => 'tree',
            'focus' => 'focus',
            'notification' => 'bell',
            'sleep' => 'moon',
            default => 'focus',
        };
    }

    private function isCompleted(Challenge $challenge, ?UserChallenge $participation): bool
    {
        if ($participation === null) {
            return false;
        }

        return $participation->status === ChallengeStatus::Completed->value
            || (int) $participation->progress_value >= $this->targetFor($challenge, $participation);
    }

    private function isAvailable(Challenge $challenge): bool
    {
        $now = now();

        if (! $challenge->is_active) {
            return false;
        }

        if ($challenge->starts_at !== null && $challenge->starts_at->isAfter($now)) {
            return false;
        }

        return $challenge->ends_at === null || $challenge->ends_at->isAfter($now);
    }

    private function weeklyRewardPoints(User $user): int
    {
        return (int) $user->pointsTransactions()
            ->where('transaction_type', 'earn')
            ->where('created_at', '>=', today()->subDays(6)->startOfDay())
            ->sum('amount');
    }

    private function streakDays(User $user): int
    {
        $dates = $user->userChallenges()
            ->where('status', ChallengeStatus::Completed->value)
            ->whereNotNull('completed_at')
            ->pluck('completed_at')
            ->map(fn (mixed $value): string => CarbonImmutable::parse($value)
                ->timezone(config('app.timezone'))
                ->toDateString())
            ->unique()
            ->sortDesc()
            ->values()
            ->all();

        if ($dates === []) {
            return 0;
        }

        $cursor = today();

        if (! in_array($cursor->toDateString(), $dates, true)) {
            $cursor = $cursor->copy()->subDay();

            if (! in_array($cursor->toDateString(), $dates, true)) {
                return 0;
            }
        }

        $streak = 0;

        while (in_array($cursor->toDateString(), $dates, true)) {
            $streak++;
            $cursor = $cursor->copy()->subDay();
        }

        return $streak;
    }

    private function screenTimeLimitFor(User $user): int
    {
        $preferences = $user->preferences?->preferences ?? [];

        return array_key_exists('daily_screen_time_limit_minutes', $preferences)
            ? (int) $preferences['daily_screen_time_limit_minutes']
            : self::DEFAULT_SCREEN_TIME_LIMIT;
    }

    private function timeLabel(CarbonInterface $completedAt): string
    {
        $local = $completedAt->copy()->timezone(config('app.timezone'));
        $time = $local->format('H.i').' WIB';
        $date = $local->toDateString();

        if ($date === today()->toDateString()) {
            return "Hari ini, {$time}";
        }

        if ($date === today()->subDay()->toDateString()) {
            return "Kemarin, {$time}";
        }

        return $local->locale('id')->translatedFormat('d M Y').", {$time}";
    }
}
