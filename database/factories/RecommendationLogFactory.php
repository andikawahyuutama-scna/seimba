<?php

namespace Database\Factories;

use App\Models\RecommendationLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<RecommendationLog>
 */
class RecommendationLogFactory extends Factory
{
    protected $model = RecommendationLog::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'recommendation_id' => null,
            'analysis_type' => 'life_balance',
            'input_snapshot' => ['date' => today()->toDateString()],
            'output_snapshot' => ['recommendations' => []],
            'engine_version' => 'life-balance-rule-v1',
        ];
    }
}
