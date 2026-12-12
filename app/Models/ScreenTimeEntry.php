<?php

namespace App\Models;

use Database\Factories\ScreenTimeEntryFactory;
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
