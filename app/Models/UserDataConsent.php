<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string $data_category
 * @property bool $is_allowed
 * @property string|null $consent_version
 * @property CarbonInterface|null $consented_at
 * @property CarbonInterface|null $revoked_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User $user
 *
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereConsentVersion($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereConsentedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereDataCategory($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereIsAllowed($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereRevokedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|UserDataConsent whereUserId($value)
 *
 * @mixin \Eloquent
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
