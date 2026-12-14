<?php

namespace App\Models;

use Database\Factories\ScreenTimeEntryFactory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $screen_time_import_id
 * @property Carbon $recorded_date
 * @property int $total_duration_minutes
 * @property string $source_type
 * @property string|null $notes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, ScreenTimeAppUsage> $appUsages
 * @property-read int|null $app_usages_count
 * @property-read ScreenTimeImport|null $screenTimeImport
 * @property-read User $user
 *
 * @method static \Database\Factories\ScreenTimeEntryFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereNotes($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereRecordedDate($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereScreenTimeImportId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereSourceType($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereTotalDurationMinutes($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeEntry whereUserId($value)
 *
 * @mixin \Eloquent
 */
class ScreenTimeEntry extends Model
{
    /** @use HasFactory<ScreenTimeEntryFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'screen_time_import_id',
        'recorded_date',
        'total_duration_minutes',
        'source_type',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'recorded_date' => 'date',
            'total_duration_minutes' => 'integer',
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
     * @return BelongsTo<ScreenTimeImport, $this>
     */
    public function screenTimeImport(): BelongsTo
    {
        return $this->belongsTo(ScreenTimeImport::class);
    }

    /**
     * @return HasMany<ScreenTimeAppUsage, $this>
     */
    public function appUsages(): HasMany
    {
        return $this->hasMany(ScreenTimeAppUsage::class);
    }
}
