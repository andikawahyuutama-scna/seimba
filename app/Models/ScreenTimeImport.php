<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ScreenTimeImport extends Model
{
    protected $fillable = [
        'user_id',
        'source_type',
        'status',
        'original_filename',
        'imported_at',
        'rows_imported',
        'error_message',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'imported_at' => 'datetime',
            'rows_imported' => 'integer',
            'metadata' => 'array',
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
     * @return HasMany<ScreenTimeEntry, $this>
     */
    public function entries(): HasMany
    {
        return $this->hasMany(ScreenTimeEntry::class);
    }
}
