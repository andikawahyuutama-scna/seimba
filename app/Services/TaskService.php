<?php

namespace App\Services;

use App\Enums\TaskStatus;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class TaskService
{
    public const TASK_COMPLETION_REWARD = 25;

    public function __construct(private readonly PointsService $points) {}

    /**
     * @param  array{category?: string|null, status?: string|null}  $filters
     * @return Collection<int, Task>
     */
    public function listForUser(User $user, array $filters = []): Collection
    {
        return $user->tasks()
            ->when(
                isset($filters['category']) && $filters['category'] !== null,
                fn ($query) => $query->where('category', $filters['category']),
            )
            ->when(
                isset($filters['status']) && $filters['status'] !== null,
                fn ($query) => $query->where('status', $filters['status']),
            )
            ->orderByDesc('created_at')
            ->get();
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function createForUser(User $user, array $data): Task
    {
        return DB::transaction(function () use ($user, $data): Task {
            $status = TaskStatus::tryFrom((string) ($data['status'] ?? '')) ?? TaskStatus::Pending;

            $task = $user->tasks()->create([
                'title' => $data['title'],
                'description' => $data['description'] ?? null,
                'category' => $data['category'],
                'priority' => $data['priority'],
                'status' => $status,
                'scheduled_start_at' => $data['scheduled_start_at'] ?? null,
                'due_at' => $data['due_at'] ?? null,
                'estimated_duration_minutes' => $data['estimated_duration_minutes'] ?? null,
                'completed_at' => $status === TaskStatus::Completed ? now() : null,
            ]);

            $this->rewardCompletion($task);

            return $task->refresh();
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function updateTask(Task $task, array $data): Task
    {
        return DB::transaction(function () use ($task, $data): Task {
            $status = array_key_exists('status', $data)
                ? (TaskStatus::tryFrom((string) $data['status']) ?? $task->status)
                : $task->status;

            $task->fill([
                'title' => $data['title'] ?? $task->title,
                'description' => array_key_exists('description', $data)
                    ? $data['description']
                    : $task->description,
                'category' => $data['category'] ?? $task->category,
                'priority' => $data['priority'] ?? $task->priority,
                'status' => $status,
                'scheduled_start_at' => array_key_exists('scheduled_start_at', $data)
                    ? $data['scheduled_start_at']
                    : $task->scheduled_start_at,
                'due_at' => array_key_exists('due_at', $data)
                    ? $data['due_at']
                    : $task->due_at,
                'estimated_duration_minutes' => array_key_exists('estimated_duration_minutes', $data)
                    ? $data['estimated_duration_minutes']
                    : $task->estimated_duration_minutes,
            ]);

            $task->completed_at = match ($status) {
                TaskStatus::Completed => $task->completed_at ?? now(),
                TaskStatus::Pending => null,
            };

            $task->save();

            $this->rewardCompletion($task);

            return $task->refresh();
        });
    }

    public function deleteTask(Task $task): void
    {
        DB::transaction(fn () => $task->delete());
    }

    public function toggleTask(Task $task): Task
    {
        return DB::transaction(function () use ($task): Task {
            $completed = $task->status === TaskStatus::Completed;

            $task->status = $completed ? TaskStatus::Pending : TaskStatus::Completed;
            $task->completed_at = $completed ? null : now();
            $task->save();

            $this->rewardCompletion($task);

            return $task->refresh();
        });
    }

    private function rewardCompletion(Task $task): void
    {
        if ($task->status !== TaskStatus::Completed) {
            return;
        }

        $user = $task->user;

        if ($user === null) {
            return;
        }

        $this->points->award(
            $user,
            self::TASK_COMPLETION_REWARD,
            'task',
            $task->id,
            'Reward menyelesaikan tugas',
            ['task_id' => $task->id],
        );
    }
}
