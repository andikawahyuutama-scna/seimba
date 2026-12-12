<?php

namespace App\Models;

use Database\Factories\GardenItemFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $name
 * @property string|null $description
 * @property string $item_type
 * @property int $cost_points
 * @property string|null $asset_key
 * @property string $rarity
 * @property bool $is_active
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class GardenItem extends Model
{
    /** @use HasFactory<GardenItemFactory> */
    use HasFactory;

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
