<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ScreenTimeEntry extends Model
{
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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function screenTimeImport(): BelongsTo
    {
        return $this->belongsTo(ScreenTimeImport::class);
    }

    public function appUsages(): HasMany
    {
        return $this->hasMany(ScreenTimeAppUsage::class);
    }
}
