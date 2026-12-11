<?php

namespace Database\Factories;

use App\Enums\TaskCategory;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Task>
 */
class TaskFactory extends Factory
{
    protected $model = Task::class;

    public function definition(): array
    {
        $dueAt = fake()->dateTimeBetween('now', '+7 days');

        return [
            'user_id' => User::factory(),
            'title' => fake()->sentence(4),
            'description' => fake()->optional()->sentence(),
            'category' => fake()->randomElement(TaskCategory::cases())->value,
            'priority' => fake()->randomElement(TaskPriority::cases())->value,
            'status' => TaskStatus::Pending->value,
            'scheduled_start_at' => (clone $dueAt)->modify('-1 hour'),
            'due_at' => $dueAt,
            'estimated_duration_minutes' => fake()->randomElement([15, 25, 30, 60]),
            'completed_at' => null,
        ];
    }

    public function completed(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => TaskStatus::Completed->value,
            'completed_at' => now(),
        ]);
    }
}
