<?php

namespace Database\Factories;

use App\Models\GardenItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GardenItem>
 */
class GardenItemFactory extends Factory
{
    protected $model = GardenItem::class;

    public function definition(): array
    {
        return [
            'name' => fake()->words(2, true),
            'description' => fake()->sentence(),
            'item_type' => fake()->randomElement(['plant', 'decor', 'structure']),
            'cost_points' => fake()->randomElement([50, 60, 70, 80, 100, 120]),
            'asset_key' => fake()->unique()->slug(2),
            'rarity' => fake()->randomElement(['common', 'rare']),
            'is_active' => true,
        ];
    }
}
