<?php

namespace App\Models;

use Database\Factories\ScreenTimeActivityChunkFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $chunk_uuid
 * @property Carbon $started_at
 * @property Carbon $ended_at
 * @property int $duration_seconds
 * @property string $timezone
 * @property Carbon $recorded_date
 * @property string $reason
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Database\Factories\ScreenTimeActivityChunkFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeActivityChunk newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeActivityChunk newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeActivityChunk query()
 */
class ScreenTimeActivityChunk extends Model
{
    /** @use HasFactory<ScreenTimeActivityChunkFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'chunk_uuid',
        'started_at',
        'ended_at',
        'duration_seconds',
        'timezone',
        'recorded_date',
        'reason',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
            'duration_seconds' => 'integer',
            'recorded_date' => 'date',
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
