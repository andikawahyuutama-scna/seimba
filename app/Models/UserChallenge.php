<?php

namespace App\Models;

use Database\Factories\UserChallengeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $challenge_id
 * @property string $status
 * @property int $progress_value
 * @property int $target_sessions
 * @property int $duration_minutes
 * @property Carbon|null $started_at
 * @property Carbon|null $completed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Challenge $challenge
 * @property-read User $user
 *
 * @method static \Database\Factories\UserChallengeFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereChallengeId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereCompletedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereDurationMinutes($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereProgressValue($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereStartedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereStatus($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereTargetSessions($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserChallenge whereUserId($value)
 *
 * @mixin \Eloquent
 */
class UserChallenge extends Model
{
    /** @use HasFactory<UserChallengeFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'challenge_id',
        'status',
        'progress_value',
        'target_sessions',
        'duration_minutes',
        'started_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'progress_value' => 'integer',
            'target_sessions' => 'integer',
            'duration_minutes' => 'integer',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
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
     * @return BelongsTo<Challenge, $this>
     */
    public function challenge(): BelongsTo
    {
        return $this->belongsTo(Challenge::class);
    }
}
