<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
