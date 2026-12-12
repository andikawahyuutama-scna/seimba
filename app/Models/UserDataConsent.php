<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $data_category
 * @property bool $is_allowed
 * @property string|null $consent_version
 * @property Carbon|null $consented_at
 * @property Carbon|null $revoked_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class UserDataConsent extends Model
{
    protected $fillable = [
        'user_id',
        'data_category',
        'is_allowed',
        'consent_version',
        'consented_at',
        'revoked_at',
    ];

    protected function casts(): array
    {
        return [
            'is_allowed' => 'boolean',
            'consented_at' => 'datetime',
            'revoked_at' => 'datetime',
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
