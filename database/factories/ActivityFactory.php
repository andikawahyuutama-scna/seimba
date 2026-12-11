<?php

namespace Database\Factories;

use App\Models\Activity;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Activity>
 */
class ActivityFactory extends Factory
{
    protected $model = Activity::class;

    public function definition(): array
    {
        $startedAt = fake()->dateTimeBetween('today 06:00', 'today 22:00');
        $duration = fake()->numberBetween(10, 120);

        return [
            'user_id' => User::factory(),
            'task_id' => null,
            'activity_type' => fake()->randomElement(['focus', 'break', 'exercise', 'study']),
            'title' => fake()->sentence(3),
            'started_at' => $startedAt,
            'ended_at' => (clone $startedAt)->modify("+{$duration} minutes"),
            'duration_minutes' => $duration,
            'is_offline' => fake()->boolean(),
            'metadata' => null,
        ];
    }
}
