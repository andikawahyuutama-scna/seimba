<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property string|null $title
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, AiMessage> $messages
 * @property-read int|null $messages_count
 * @property-read User $user
 *
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation whereTitle($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation whereUpdatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|AiConversation whereUserId($value)
 *
 * @mixin \Eloquent
 */
class AiConversation extends Model
{
    protected $fillable = [
        'user_id',
        'title',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<AiMessage, $this>
     */
    public function messages(): HasMany
    {
        return $this->hasMany(AiMessage::class, 'conversation_id');
    }
}
