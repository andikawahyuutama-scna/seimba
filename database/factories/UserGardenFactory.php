<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\UserGarden;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<UserGarden>
 */
class UserGardenFactory extends Factory
{
    protected $model = UserGarden::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'name' => 'My Garden',
            'level' => 1,
            'experience' => fake()->numberBetween(0, 600),
            'garden_state' => [
                'planted_items' => [],
            ],
        ];
    }
}
