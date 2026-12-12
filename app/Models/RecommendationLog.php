<?php

namespace App\Models;

use Database\Factories\RecommendationLogFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $recommendation_id
 * @property string $analysis_type
 * @property array<string, mixed>|null $input_snapshot
 * @property array<string, mixed>|null $output_snapshot
 * @property string|null $engine_version
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class RecommendationLog extends Model
{
    /** @use HasFactory<RecommendationLogFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'recommendation_id',
        'analysis_type',
        'input_snapshot',
        'output_snapshot',
        'engine_version',
    ];

    protected function casts(): array
    {
        return [
            'input_snapshot' => 'array',
            'output_snapshot' => 'array',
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
     * @return BelongsTo<Recommendation, $this>
     */
    public function recommendation(): BelongsTo
    {
        return $this->belongsTo(Recommendation::class);
    }
}
