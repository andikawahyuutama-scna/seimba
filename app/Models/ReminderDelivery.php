<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * A claimed reminder delivery owned by one user.
 *
 * @property int $id
 * @property int $user_id
 * @property string $reminder_type
 * @property string|null $reference_type
 * @property int|null $reference_id
 * @property Carbon|null $scheduled_for
 * @property Carbon|null $sent_at
 * @property string $deduplication_key
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 */
class ReminderDelivery extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'reminder_type',
        'reference_type',
        'reference_id',
        'scheduled_for',
        'sent_at',
        'deduplication_key',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'reference_id' => 'integer',
            'scheduled_for' => 'datetime',
            'sent_at' => 'datetime',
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
