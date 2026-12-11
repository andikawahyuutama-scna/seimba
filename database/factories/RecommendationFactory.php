<?php

namespace Database\Factories;

use App\Enums\RecommendationPriority;
use App\Enums\RecommendationStatus;
use App\Enums\RecommendationType;
use App\Models\Recommendation;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Recommendation>
 */
class RecommendationFactory extends Factory
{
    protected $model = Recommendation::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'recommendation_type' => RecommendationType::PositiveHabit->value,
            'title' => fake()->sentence(4),
            'message' => fake()->sentence(12),
            'rationale' => fake()->sentence(10),
            'priority' => RecommendationPriority::Low->value,
            'status' => RecommendationStatus::Active->value,
            'context' => null,
            'generated_at' => now(),
            'expires_at' => today()->endOfDay(),
        ];
    }
}
