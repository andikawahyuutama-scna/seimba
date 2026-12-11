<?php

namespace Database\Factories;

use App\Models\ScreenTimeEntry;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ScreenTimeEntry>
 */
class ScreenTimeEntryFactory extends Factory
{
    protected $model = ScreenTimeEntry::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'screen_time_import_id' => null,
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => fake()->numberBetween(30, 480),
            'source_type' => 'manual',
            'notes' => null,
        ];
    }
}
