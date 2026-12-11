<?php

namespace Database\Factories;

use App\Models\PointsTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PointsTransaction>
 */
class PointsTransactionFactory extends Factory
{
    protected $model = PointsTransaction::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'transaction_type' => 'earn',
            'amount' => fake()->randomElement([10, 20, 25, 30, 40, 50]),
            'source_type' => fake()->randomElement(['check_in', 'task', 'challenge']),
            'source_id' => fake()->numberBetween(1, 100),
            'description' => fake()->sentence(),
            'metadata' => null,
        ];
    }

    public function spend(): static
    {
        return $this->state(fn (array $attributes): array => [
            'transaction_type' => 'spend',
        ]);
    }
}
