<?php

namespace App\Models;

use Database\Factories\UserGardenFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property int $level
 * @property int $experience
 * @property array<string, mixed>|null $garden_state
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class UserGarden extends Model
{
    /** @use HasFactory<UserGardenFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'name',
        'level',
        'experience',
        'garden_state',
    ];

    protected function casts(): array
    {
        return [
            'level' => 'integer',
            'experience' => 'integer',
            'garden_state' => 'array',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
