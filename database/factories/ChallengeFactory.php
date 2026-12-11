<?php

namespace Database\Factories;

use App\Models\Challenge;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Challenge>
 */
class ChallengeFactory extends Factory
{
    protected $model = Challenge::class;

    public function definition(): array
    {
        return [
            'title' => fake()->unique()->sentence(3),
            'description' => fake()->sentence(),
            'category' => fake()->randomElement(['break', 'reading', 'outdoor', 'focus', 'notification', 'sleep']),
            'difficulty' => fake()->randomElement(['easy', 'medium', 'hard']),
            'target_value' => fake()->numberBetween(1, 3),
            'target_unit' => 'session',
            'points_reward' => fake()->randomElement([20, 30, 40, 45, 50, 60]),
            'starts_at' => null,
            'ends_at' => null,
            'is_active' => true,
        ];
    }
}
