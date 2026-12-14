<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $user_id
 * @property string $source_type
 * @property string $status
 * @property string|null $original_filename
 * @property CarbonImmutable|null $imported_at
 * @property int $rows_imported
 * @property string|null $error_message
 * @property array<array-key, mixed>|null $metadata
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 * @property-read Collection<int, ScreenTimeEntry> $entries
 * @property-read int|null $entries_count
 * @property-read User $user
 *
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereErrorMessage($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereImportedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereMetadata($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereOriginalFilename($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereRowsImported($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereSourceType($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereStatus($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|ScreenTimeImport whereUserId($value)
 *
 * @mixin \Eloquent
 */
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
