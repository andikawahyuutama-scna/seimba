<?php

namespace Database\Factories;

use App\Models\UserPreference;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserPreference>
 */
class UserPreferenceFactory extends Factory
{
    protected $model = UserPreference::class;

    public function definition(): array
    {
        return [
            'preferences' => [
                'timezone' => 'Asia/Jakarta',
                'theme' => 'system',
                'notifications' => true,
                'daily_goal_minutes' => 120,
                'preferred_work_duration' => 25,
                'preferred_break_duration' => 5,
                'reminder_enabled' => true,
            ],
        ];
    }
}
