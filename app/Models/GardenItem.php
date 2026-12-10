<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GardenItem extends Model
{
    protected $fillable = [
        'name',
        'description',
        'item_type',
        'cost_points',
        'asset_key',
        'rarity',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'cost_points' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
