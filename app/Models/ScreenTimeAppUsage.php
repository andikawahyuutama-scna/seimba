<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $screen_time_entry_id
 * @property string $app_name
 * @property string|null $category
 * @property int $duration_minutes
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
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
