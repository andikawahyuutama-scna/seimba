<?php

namespace App\Services;

use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class PreferenceService
{
    public const THEMES = ['light', 'dark', 'system'];

    public const REMINDER_CATEGORIES = [
        'upcoming_tasks',
        'overdue_tasks',
        'daily_check_in',
        'work_break',
        'screen_time',
        'digital_habits',
        'weekly_insight',
    ];

    /**
     * Profile page fields that do not have dedicated columns. They live in the
     * flexible user_preferences.preferences JSON payload.
     */
    public const PROFILE_DETAIL_KEYS = [
        'phone',
        'focus',
        'goal',
        'reminder_time',
        'hobby',
        'age',
        'height',
        'weight',
    ];

    /**
     * Safe defaults. Every value is merged over stored preferences so older
     * rows keep working after new keys are introduced.
     *
     * @return array<string, mixed>
     */
    public function defaults(): array
    {
        return [
            'theme' => 'system',
            'timezone' => (string) config('app.timezone', 'Asia/Jakarta'),
            'notifications' => true,
            'reminder_enabled' => true,
            'daily_goal_minutes' => 120,
            'preferred_work_duration' => 25,
            'preferred_break_duration' => 5,
            'daily_screen_time_limit_minutes' => 360,
            'daily_check_in_time' => '08:00',
            'quiet_hours_enabled' => (bool) config('reminders.quiet_hours.enabled', false),
            'quiet_hours_start' => (string) config('reminders.quiet_hours.start', '22:00'),
            'quiet_hours_end' => (string) config('reminders.quiet_hours.end', '07:00'),
            'daily_reminder_limit' => (int) config('reminders.default_daily_limit', 5),
            'reminder_categories' => array_fill_keys(self::REMINDER_CATEGORIES, true),
            'profile_details' => $this->emptyProfileDetails(),
        ];
    }

    /**
     * @param  array<string, mixed>|null  $preferences
     * @return array<string, string|int|null>
     */
    public function profileDetailsFor(User $user, ?array $preferences = null): array
    {
        $details = ($preferences ?? $this->for($user))['profile_details'] ?? [];

        return $this->normalizeProfileDetails(
            is_array($details) ? $details : [],
        );
    }

    /**
     * @param  array<string, mixed>  $details
     * @return array<string, string|int|null>
     */
    public function updateProfileDetails(User $user, array $details): array
    {
        $merged = $this->normalizeProfileDetails(array_merge(
            $this->profileDetailsFor($user),
            $details,
        ));

        $this->updateFor($user, ['profile_details' => $merged]);

        return $merged;
    }

    /**
     * @return array<string, null>
     */
    private function emptyProfileDetails(): array
    {
        return array_fill_keys(self::PROFILE_DETAIL_KEYS, null);
    }

    /**
     * @param  array<string, mixed>  $details
     * @return array<string, string|int|null>
     */
    private function normalizeProfileDetails(array $details): array
    {
        $normalized = [];

        foreach (['phone', 'focus', 'goal', 'reminder_time', 'hobby'] as $key) {
            $value = $details[$key] ?? null;
            $normalized[$key] = is_string($value) && trim($value) !== ''
                ? trim($value)
                : null;
        }

        foreach (['age', 'height', 'weight'] as $key) {
            $value = $details[$key] ?? null;
            $normalized[$key] = is_numeric($value) ? (int) $value : null;
        }

        return $normalized;
    }

    /**
     * @return array<string, mixed>
     */
    public function for(User $user): array
    {
        $preference = $user->preferences()->firstOrNew([]);

        return $this->merge($preference->preferences ?? []);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function updateFor(User $user, array $data): array
    {
        return DB::transaction(function () use ($user, $data): array {
            $preference = $user->preferences()->firstOrNew([]);
            $current = $this->merge($preference->preferences ?? []);

            $categories = $current['reminder_categories'];

            if (isset($data['reminder_categories']) && is_array($data['reminder_categories'])) {
                $categories = array_merge($categories, $data['reminder_categories']);
            }

            $updated = array_merge($current, $data);
            $updated['reminder_categories'] = $categories;

            $preference->preferences = $updated;
            $preference->save();

            return $updated;
        });
    }

    public function timezoneFor(User $user): string
    {
        $timezone = $this->for($user)['timezone'];

        return is_string($timezone) && $timezone !== ''
            ? $timezone
            : (string) config('app.timezone', 'Asia/Jakarta');
    }

    public function remindersEnabled(User $user): bool
    {
        $preferences = $this->for($user);

        return (bool) ($preferences['notifications'] ?? true)
            && (bool) ($preferences['reminder_enabled'] ?? true);
    }

    /**
     * Whether the user's local clock is currently inside their quiet hours.
     * The range is start-inclusive and end-exclusive, and may cross midnight.
     */
    public function isQuietHours(User $user, ?CarbonInterface $now = null): bool
    {
        $preferences = $this->for($user);
        $timezone = $this->safeTimezone($preferences['timezone'] ?? null);
        $localNow = CarbonImmutable::instance($now ?? now())->setTimezone($timezone);

        return $this->isQuietHoursFor($preferences, $localNow);
    }

    /**
     * @param  array<string, mixed>  $preferences
     */
    public function isQuietHoursFor(array $preferences, CarbonImmutable $localNow): bool
    {
        if (! (bool) ($preferences['quiet_hours_enabled'] ?? false)) {
            return false;
        }

        $start = $this->minutesFromTime(
            (string) ($preferences['quiet_hours_start'] ?? ''),
            22 * 60,
        );
        $end = $this->minutesFromTime(
            (string) ($preferences['quiet_hours_end'] ?? ''),
            7 * 60,
        );

        if ($start === $end) {
            return false;
        }

        $now = ($localNow->hour * 60) + $localNow->minute;

        return $start < $end
            ? ($now >= $start && $now < $end)
            : ($now >= $start || $now < $end);
    }

    /**
     * @param  array<string, mixed>  $saved
     * @return array<string, mixed>
     */
    private function merge(array $saved): array
    {
        $defaults = $this->defaults();
        $merged = array_merge($defaults, $saved);
        $merged['quiet_hours_enabled'] = (bool) ($merged['quiet_hours_enabled'] ?? false);
        $merged['quiet_hours_start'] = $this->normalizeClockTime(
            $merged['quiet_hours_start'] ?? null,
            (string) $defaults['quiet_hours_start'],
        );
        $merged['quiet_hours_end'] = $this->normalizeClockTime(
            $merged['quiet_hours_end'] ?? null,
            (string) $defaults['quiet_hours_end'],
        );

        $categories = is_array($saved['reminder_categories'] ?? null)
            ? $saved['reminder_categories']
            : [];

        $merged['reminder_categories'] = array_merge(
            $defaults['reminder_categories'],
            array_intersect_key($categories, $defaults['reminder_categories']),
        );

        return $merged;
    }

    public function safeTimezone(mixed $value): string
    {
        if (is_string($value) && in_array($value, timezone_identifiers_list(), true)) {
            return $value;
        }

        $fallback = (string) config('app.timezone', 'Asia/Jakarta');

        if (in_array($fallback, timezone_identifiers_list(), true)) {
            return $fallback;
        }

        return 'Asia/Jakarta';
    }

    private function normalizeClockTime(mixed $value, string $fallback): string
    {
        if (! is_string($value) || preg_match('/^(\d{1,2}):(\d{2})$/', $value, $matches) !== 1) {
            return $fallback;
        }

        $hours = (int) $matches[1];
        $minutes = (int) $matches[2];

        if ($hours > 23 || $minutes > 59) {
            return $fallback;
        }

        return sprintf('%02d:%02d', $hours, $minutes);
    }

    private function minutesFromTime(string $time, int $fallback): int
    {
        if (preg_match('/^(\d{1,2}):(\d{2})$/', $time, $matches) !== 1) {
            return $fallback;
        }

        $hours = (int) $matches[1];
        $minutes = (int) $matches[2];

        if ($hours > 23 || $minutes > 59) {
            return $fallback;
        }

        return ($hours * 60) + $minutes;
    }
}
