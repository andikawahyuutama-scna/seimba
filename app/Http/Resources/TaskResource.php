<?php

namespace App\Http\Resources;

use App\Enums\TaskStatus;
use App\Models\Task;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Task
 */
class TaskResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Task $task */
        $task = $this->resource;
        $start = $task->scheduled_start_at;
        $due = $task->due_at;
        $date = $due ?? $start ?? $task->created_at;

        return [
            'id' => $task->id,
            'title' => $task->title,
            'description' => $task->description,
            'note' => $task->description,
            'category' => $task->category?->label(),
            'categoryKey' => $task->category?->value,
            'priority' => $task->priority?->label(),
            'priorityKey' => $task->priority?->value,
            'status' => $task->status?->value,
            'done' => $task->status === TaskStatus::Completed,
            'date' => $date?->copy()->timezone(config('app.timezone'))->format('Y-m-d'),
            'startTime' => $start?->copy()->timezone(config('app.timezone'))->format('H:i')
                ?? $date?->copy()->timezone(config('app.timezone'))->format('H:i'),
            'endTime' => $due?->copy()->timezone(config('app.timezone'))->format('H:i')
                ?? $date?->copy()->timezone(config('app.timezone'))->format('H:i'),
            'scheduledStartAt' => $start?->toIso8601String(),
            'dueAt' => $due?->toIso8601String(),
            'estimatedDurationMinutes' => $task->estimated_duration_minutes,
            'duration' => $this->formatDuration($task->estimated_duration_minutes),
            'completedAt' => $task->completed_at?->toIso8601String(),
        ];
    }

    private function formatDuration(?int $minutes): string
    {
        if ($minutes === null) {
            return 'Belum ditentukan';
        }

        if ($minutes >= 60) {
            $hours = intdiv($minutes, 60);
            $remaining = $minutes % 60;

            return $remaining > 0
                ? "{$hours}j {$remaining}m"
                : "{$hours}j";
        }

        return "{$minutes} menit";
    }
}
