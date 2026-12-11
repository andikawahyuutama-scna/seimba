<?php

namespace App\Models;

use App\Enums\RecommendationPriority;
use App\Enums\RecommendationStatus;
use App\Enums\RecommendationType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Recommendation extends Model
{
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
