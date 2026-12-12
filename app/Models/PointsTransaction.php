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
