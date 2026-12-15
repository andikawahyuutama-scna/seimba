<?php

namespace App\Services;

use App\Models\User;

class PersonalDataExportService
{
    public function __construct(
        private readonly PreferenceService $preferences,
        private readonly PrivacyService $privacy,
    ) {}

    /**
     * Export every user-owned record needed to understand and port the
     * account. Credentials, tokens, and 2FA secrets are never included.
     *
     * @return array<string, mixed>
     */
    public function exportFor(User $user): array
    {
        return [
            'exportedAt' => now()->toIso8601String(),
            'formatVersion' => 1,
            'account' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'emailVerifiedAt' => $user->email_verified_at?->toIso8601String(),
                'createdAt' => $user->created_at?->toIso8601String(),
                'updatedAt' => $user->updated_at?->toIso8601String(),
            ],
            'preferences' => $this->preferences->for($user),
            'consents' => $this->privacy->consentStateFor($user),
            'pushSubscriptions' => $this->pushSubscriptions($user),
            'checkIns' => $this->checkIns($user),
            'tasks' => $this->tasks($user),
            'screenTimeEntries' => $this->screenTime($user),
            'activities' => $this->activities($user),
            'challenges' => $this->challenges($user),
            'garden' => $user->userGarden !== null ? [
                'name' => $user->userGarden->name,
                'level' => $user->userGarden->level,
                'experience' => $user->userGarden->experience,
                'state' => $user->userGarden->garden_state,
            ] : null,
            'points' => $this->points($user),
            'recommendations' => $this->recommendations($user),
            'aiConversations' => $this->aiConversations($user),
        ];
    }

    /**
     * Push endpoints and encryption keys are credentials, so the export only
     * includes the push service host and usage metadata.
     *
     * @return list<array<string, mixed>>
     */
    private function pushSubscriptions(User $user): array
    {
        $items = [];

        foreach ($user->pushSubscriptions()->orderBy('created_at')->get() as $subscription) {
            $host = parse_url($subscription->endpoint, PHP_URL_HOST);

            $items[] = [
                'endpointHost' => is_string($host) ? $host : null,
                'userAgent' => $subscription->user_agent,
                'createdAt' => $subscription->created_at?->toIso8601String(),
                'lastUsedAt' => $subscription->last_used_at?->toIso8601String(),
                'failureCount' => $subscription->failure_count,
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function checkIns(User $user): array
    {
        $items = [];

        foreach ($user->dailyCheckIns()->orderBy('check_in_date')->get() as $checkIn) {
            $items[] = [
                'date' => $checkIn->check_in_date->toDateString(),
                'mood' => $checkIn->mood_label?->value,
                'moodScore' => $checkIn->mood_score,
                'energy' => $checkIn->energy_level,
                'focus' => $checkIn->focus_level,
                'notes' => $checkIn->notes,
                'createdAt' => $checkIn->created_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function tasks(User $user): array
    {
        $items = [];

        foreach ($user->tasks()->orderBy('created_at')->get() as $task) {
            $items[] = [
                'title' => $task->title,
                'description' => $task->description,
                'category' => $task->category->value,
                'priority' => $task->priority->value,
                'status' => $task->status->value,
                'scheduledStartAt' => $task->scheduled_start_at?->toIso8601String(),
                'dueAt' => $task->due_at?->toIso8601String(),
                'estimatedDurationMinutes' => $task->estimated_duration_minutes,
                'completedAt' => $task->completed_at?->toIso8601String(),
                'createdAt' => $task->created_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function screenTime(User $user): array
    {
        $items = [];

        foreach ($user->screenTimeEntries()->with('appUsages')->orderBy('recorded_date')->get() as $entry) {
            $usages = [];

            foreach ($entry->appUsages as $usage) {
                $usages[] = [
                    'appName' => $usage->app_name,
                    'category' => $usage->category,
                    'durationMinutes' => $usage->duration_minutes,
                ];
            }

            $items[] = [
                'date' => $entry->recorded_date->toDateString(),
                'totalDurationMinutes' => $entry->total_duration_minutes,
                'sourceType' => $entry->source_type,
                'notes' => $entry->notes,
                'appUsages' => $usages,
                'createdAt' => $entry->created_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function activities(User $user): array
    {
        $items = [];

        foreach ($user->activities()->orderBy('started_at')->get() as $activity) {
            $items[] = [
                'activityType' => $activity->activity_type,
                'title' => $activity->title,
                'startedAt' => $activity->started_at->toIso8601String(),
                'endedAt' => $activity->ended_at?->toIso8601String(),
                'durationMinutes' => $activity->duration_minutes,
                'isOffline' => $activity->is_offline,
                'createdAt' => $activity->created_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function challenges(User $user): array
    {
        $items = [];

        foreach ($user->userChallenges()->with('challenge')->orderBy('started_at')->get() as $challenge) {
            $items[] = [
                'title' => $challenge->challenge?->title,
                'status' => $challenge->status,
                'progressValue' => $challenge->progress_value,
                'targetSessions' => $challenge->target_sessions,
                'durationMinutes' => $challenge->duration_minutes,
                'startedAt' => $challenge->started_at?->toIso8601String(),
                'completedAt' => $challenge->completed_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function points(User $user): array
    {
        $items = [];

        foreach ($user->pointsTransactions()->orderBy('created_at')->get() as $transaction) {
            $items[] = [
                'type' => $transaction->transaction_type,
                'amount' => $transaction->amount,
                'sourceType' => $transaction->source_type,
                'description' => $transaction->description,
                'createdAt' => $transaction->created_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function recommendations(User $user): array
    {
        $items = [];

        foreach ($user->recommendations()->orderBy('generated_at')->get() as $recommendation) {
            $items[] = [
                'type' => $recommendation->recommendation_type->value,
                'title' => $recommendation->title,
                'message' => $recommendation->message,
                'rationale' => $recommendation->rationale,
                'priority' => $recommendation->priority->value,
                'status' => $recommendation->status->value,
                'generatedAt' => $recommendation->generated_at?->toIso8601String(),
            ];
        }

        return $items;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function aiConversations(User $user): array
    {
        $items = [];

        foreach ($user->aiConversations()->with('messages')->orderBy('created_at')->get() as $conversation) {
            $messages = [];

            foreach ($conversation->messages as $message) {
                $messages[] = [
                    'role' => $message->role,
                    'content' => $message->content,
                    'createdAt' => $message->created_at?->toIso8601String(),
                ];
            }

            $items[] = [
                'title' => $conversation->title,
                'createdAt' => $conversation->created_at?->toIso8601String(),
                'messages' => $messages,
            ];
        }

        return $items;
    }
}
