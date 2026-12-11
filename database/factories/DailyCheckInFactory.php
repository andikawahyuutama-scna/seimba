<?php

namespace Database\Factories;

use App\Enums\MoodType;
use App\Models\DailyCheckIn;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DailyCheckIn>
 */
class DailyCheckInFactory extends Factory
{
    protected $model = DailyCheckIn::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'check_in_date' => today()->toDateString(),
            'mood_score' => null,
            'energy_level' => fake()->numberBetween(1, 5),
            'focus_level' => fake()->numberBetween(1, 5),
            'mood_label' => fake()->randomElement(MoodType::cases())->value,
            'notes' => fake()->optional()->sentence(),
        ];
    }
}
