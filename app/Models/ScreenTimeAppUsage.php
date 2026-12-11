<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScreenTimeAppUsage extends Model
{
    protected $fillable = [
        'screen_time_entry_id',
        'app_name',
        'category',
        'duration_minutes',
    ];

    protected function casts(): array
    {
        return [
            'duration_minutes' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<ScreenTimeEntry, $this>
     */
    public function screenTimeEntry(): BelongsTo
    {
        return $this->belongsTo(ScreenTimeEntry::class);
    }
}
