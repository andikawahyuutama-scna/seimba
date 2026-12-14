<?php

namespace App\Models;

use App\Enums\MoodType;
use Database\Factories\DailyCheckInFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property Carbon $check_in_date
 * @property int|null $mood_score
 * @property int|null $energy_level
 * @property int|null $focus_level
 * @property MoodType|null $mood_label
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Database\Factories\DailyCheckInFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereCheckInDate($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereEnergyLevel($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereFocusLevel($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereMoodLabel($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereMoodScore($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereNotes($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|DailyCheckIn whereUserId($value)
 *
 * @mixin \Eloquent
 */
class DailyCheckIn extends Model
{
    /** @use HasFactory<DailyCheckInFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'check_in_date',
        'mood_score',
        'energy_level',
        'focus_level',
        'mood_label',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'check_in_date' => 'date',
            'mood_score' => 'integer',
            'energy_level' => 'integer',
            'focus_level' => 'integer',
            'mood_label' => MoodType::class,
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
