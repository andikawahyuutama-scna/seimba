<?php

namespace App\Services;

use App\Models\User;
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
     * @return array<string, string|int|null>
     */
    public function profileDetailsFor(User $user): array
    {
        $details = $this->for($user)['profile_details'] ?? [];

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
     * @param  array<string, mixed>  $saved
     * @return array<string, mixed>
     */
    private function merge(array $saved): array
    {
        $defaults = $this->defaults();
        $merged = array_merge($defaults, $saved);

        $categories = is_array($saved['reminder_categories'] ?? null)
            ? $saved['reminder_categories']
            : [];

        $merged['reminder_categories'] = array_merge(
            $defaults['reminder_categories'],
            array_intersect_key($categories, $defaults['reminder_categories']),
        );

        return $merged;
    }
}
