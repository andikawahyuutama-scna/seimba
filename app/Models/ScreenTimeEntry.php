<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ScreenTimeEntry extends Model
{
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
