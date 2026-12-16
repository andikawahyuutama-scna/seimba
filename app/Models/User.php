<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Notifications\DatabaseNotificationCollection;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Laravel\Passkeys\Passkey;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, Activity> $activities
 * @property-read int|null $activities_count
 * @property-read Collection<int, AiConversation> $aiConversations
 * @property-read int|null $ai_conversations_count
 * @property-read Collection<int, Challenge> $challenges
 * @property-read int|null $challenges_count
 * @property-read Collection<int, DailyCheckIn> $dailyCheckIns
 * @property-read int|null $daily_check_ins_count
 * @property-read DatabaseNotificationCollection<int, DatabaseNotification> $notifications
 * @property-read int|null $notifications_count
 * @property-read Collection<int, Passkey> $passkeys
 * @property-read int|null $passkeys_count
 * @property-read Collection<int, PointsTransaction> $pointsTransactions
 * @property-read int|null $points_transactions_count
 * @property-read Collection<int, PushSubscription> $pushSubscriptions
 * @property-read int|null $push_subscriptions_count
 * @property-read Collection<int, ReminderDelivery> $reminderDeliveries
 * @property-read int|null $reminder_deliveries_count
 * @property-read UserPreference|null $preferences
 * @property-read Collection<int, RecommendationLog> $recommendationLogs
 * @property-read int|null $recommendation_logs_count
 * @property-read Collection<int, Recommendation> $recommendations
 * @property-read int|null $recommendations_count
 * @property-read Collection<int, ScreenTimeActivityChunk> $screenTimeActivityChunks
 * @property-read int|null $screen_time_activity_chunks_count
 * @property-read Collection<int, ScreenTimeEntry> $screenTimeEntries
 * @property-read int|null $screen_time_entries_count
 * @property-read Collection<int, ScreenTimeImport> $screenTimeImports
 * @property-read int|null $screen_time_imports_count
 * @property-read Collection<int, Task> $tasks
 * @property-read int|null $tasks_count
 * @property-read Collection<int, UserChallenge> $userChallenges
 * @property-read int|null $user_challenges_count
 * @property-read Collection<int, UserDataConsent> $userDataConsents
 * @property-read int|null $user_data_consents_count
 * @property-read UserGarden|null $userGarden
 *
 * @method static \Database\Factories\UserFactory factory($count = null, $state = [])
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User newModelQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User newQuery()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User query()
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereCreatedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereEmail($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereEmailVerifiedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereId($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereName($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User wherePassword($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereRememberToken($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereTwoFactorConfirmedAt($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereTwoFactorRecoveryCodes($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereTwoFactorSecret($value)
 * @method static \Illuminate\Database\Eloquent\Builder<static>|User whereUpdatedAt($value)
 *
 * @mixin \Eloquent
 */
#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * @return HasOne<UserPreference, $this>
     */
    public function preferences(): HasOne
    {
        return $this->hasOne(UserPreference::class);
    }

    /**
     * @return HasMany<DailyCheckIn, $this>
     */
    public function dailyCheckIns(): HasMany
    {
        return $this->hasMany(DailyCheckIn::class);
    }

    /**
     * @return HasMany<Task, $this>
     */
    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    /**
     * @return HasMany<Activity, $this>
     */
    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class);
    }

    /**
     * @return HasMany<Recommendation, $this>
     */
    public function recommendations(): HasMany
    {
        return $this->hasMany(Recommendation::class);
    }

    /**
     * @return HasMany<RecommendationLog, $this>
     */
    public function recommendationLogs(): HasMany
    {
        return $this->hasMany(RecommendationLog::class);
    }

    /**
     * @return HasMany<UserChallenge, $this>
     */
    public function userChallenges(): HasMany
    {
        return $this->hasMany(UserChallenge::class);
    }

    /**
     * @return BelongsToMany<Challenge, $this>
     */
    public function challenges(): BelongsToMany
    {
        return $this->belongsToMany(Challenge::class, 'user_challenges')
            ->withPivot([
                'id',
                'status',
                'progress_value',
                'started_at',
                'completed_at',
            ])
            ->withTimestamps();
    }

    /**
     * @return HasOne<UserGarden, $this>
     */
    public function userGarden(): HasOne
    {
        return $this->hasOne(UserGarden::class);
    }

    /**
     * @return HasMany<PointsTransaction, $this>
     */
    public function pointsTransactions(): HasMany
    {
        return $this->hasMany(PointsTransaction::class);
    }

    /**
     * @return HasMany<ScreenTimeImport, $this>
     */
    public function screenTimeImports(): HasMany
    {
        return $this->hasMany(ScreenTimeImport::class);
    }

    /**
     * @return HasMany<ScreenTimeActivityChunk, $this>
     */
    public function screenTimeActivityChunks(): HasMany
    {
        return $this->hasMany(ScreenTimeActivityChunk::class);
    }

    /**
     * @return HasMany<ScreenTimeEntry, $this>
     */
    public function screenTimeEntries(): HasMany
    {
        return $this->hasMany(ScreenTimeEntry::class);
    }

    /**
     * @return HasMany<PushSubscription, $this>
     */
    public function pushSubscriptions(): HasMany
    {
        return $this->hasMany(PushSubscription::class);
    }

    /**
     * @return HasMany<ReminderDelivery, $this>
     */
    public function reminderDeliveries(): HasMany
    {
        return $this->hasMany(ReminderDelivery::class);
    }

    /**
     * @return HasMany<AiConversation, $this>
     */
    public function aiConversations(): HasMany
    {
        return $this->hasMany(AiConversation::class);
    }

    /**
     * @return HasMany<UserDataConsent, $this>
     */
    public function userDataConsents(): HasMany
    {
        return $this->hasMany(UserDataConsent::class);
    }
}
