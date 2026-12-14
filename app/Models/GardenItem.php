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
 *
 * @method static \Database\Factories\GardenItemFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereAssetKey($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereCostPoints($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereDescription($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereIsActive($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereItemType($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereName($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereRarity($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|GardenItem whereUpdatedAt($value)
 *
 * @mixin \Eloquent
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
