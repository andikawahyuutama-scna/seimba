<?php

namespace App\Models;

use Database\Factories\PointsTransactionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $transaction_type
 * @property int $amount
 * @property string|null $source_type
 * @property int|null $source_id
 * @property string|null $description
 * @property array<string, mixed>|null $metadata
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Database\Factories\PointsTransactionFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereAmount($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereDescription($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereMetadata($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereSourceId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereSourceType($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereTransactionType($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|PointsTransaction whereUserId($value)
 *
 * @mixin \Eloquent
 */
class PointsTransaction extends Model
{
    /** @use HasFactory<PointsTransactionFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'transaction_type',
        'amount',
        'source_type',
        'source_id',
        'description',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'source_id' => 'integer',
            'metadata' => 'array',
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
