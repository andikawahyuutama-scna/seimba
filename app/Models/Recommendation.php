<?php

namespace App\Models;

use App\Enums\RecommendationPriority;
use App\Enums\RecommendationStatus;
use App\Enums\RecommendationType;
use Database\Factories\RecommendationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property RecommendationType $recommendation_type
 * @property string $title
 * @property string $message
 * @property string|null $rationale
 * @property RecommendationPriority $priority
 * @property RecommendationStatus $status
 * @property array<string, mixed>|null $context
 * @property Carbon|null $generated_at
 * @property Carbon|null $expires_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Recommendation extends Model
{
    /** @use HasFactory<RecommendationFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'recommendation_type',
        'title',
        'message',
        'rationale',
        'priority',
        'status',
        'context',
        'generated_at',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'recommendation_type' => RecommendationType::class,
            'priority' => RecommendationPriority::class,
            'status' => RecommendationStatus::class,
            'context' => 'array',
            'generated_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<RecommendationLog, $this>
     */
    public function logs(): HasMany
    {
        return $this->hasMany(RecommendationLog::class);
    }
}
