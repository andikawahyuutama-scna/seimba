<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserPreference;
use App\Services\PreferenceService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PreferenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_update_preferences(): void
    {
        $this->patchJson(route('preferences.update'), [
            'theme' => 'dark',
        ])->assertUnauthorized();
    }

    public function test_unverified_users_can_update_preferences(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->patchJson(route('preferences.update'), [
                'theme' => 'dark',
            ])
            ->assertRedirect();
    }

    public function test_profile_page_returns_safe_preference_defaults(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('profile.demo'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('profile')
                ->missing('preferences.theme')
                ->where('preferences.timezone', config('app.timezone'))
                ->where('preferences.notifications', true)
                ->where('preferences.reminder_enabled', true)
                ->where('preferences.daily_goal_minutes', 120)
                ->where('preferences.preferred_work_duration', 25)
                ->where('preferences.preferred_break_duration', 5)
                ->where('preferences.daily_screen_time_limit_minutes', 360)
                ->where('preferences.daily_check_in_time', '08:00')
                ->has('preferences.reminder_categories')
                ->has('privacy.consents')
                ->has('privacy.categories')
                ->missing('options.themes')
                ->has('options.timezones')
                ->has('options.reminderCategories')
                ->has('account.stats'));
    }

    public function test_user_can_persist_all_preferences(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'theme' => 'dark',
                'timezone' => 'Asia/Tokyo',
                'notifications' => false,
                'reminder_enabled' => false,
                'daily_goal_minutes' => 90,
                'preferred_work_duration' => 45,
                'preferred_break_duration' => 10,
                'daily_screen_time_limit_minutes' => 240,
                'daily_check_in_time' => '07:30',
                'reminder_categories' => [
                    'upcoming_tasks' => false,
                    'daily_check_in' => true,
                ],
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $preferences = $user->preferences()->firstOrFail()->preferences;

        $this->assertSame('dark', $preferences['theme']);
        $this->assertSame('Asia/Tokyo', $preferences['timezone']);
        $this->assertFalse($preferences['notifications']);
        $this->assertFalse($preferences['reminder_enabled']);
        $this->assertSame(90, $preferences['daily_goal_minutes']);
        $this->assertSame(45, $preferences['preferred_work_duration']);
        $this->assertSame(10, $preferences['preferred_break_duration']);
        $this->assertSame(240, $preferences['daily_screen_time_limit_minutes']);
        $this->assertSame('07:30', $preferences['daily_check_in_time']);
        $this->assertFalse($preferences['reminder_categories']['upcoming_tasks']);
        $this->assertTrue($preferences['reminder_categories']['daily_check_in']);
        $this->assertTrue($preferences['reminder_categories']['overdue_tasks']);
    }

    public function test_user_can_persist_each_supported_theme_mode(): void
    {
        $user = User::factory()->create();

        foreach (PreferenceService::THEMES as $theme) {
            $this->actingAs($user)
                ->patch(route('preferences.update'), ['theme' => $theme])
                ->assertSessionHasNoErrors();

            $this->assertSame(
                $theme,
                $user->preferences()->firstOrFail()->preferences['theme'],
            );
        }
    }

    public function test_preferences_are_merged_without_losing_existing_keys(): void
    {
        $user = User::factory()->create();

        UserPreference::factory()->for($user)->create([
            'preferences' => [
                'timezone' => 'Asia/Makassar',
                'daily_goal_minutes' => 150,
                'reminder_categories' => [
                    'weekly_insight' => false,
                ],
            ],
        ]);

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'theme' => 'light',
            ])
            ->assertSessionHasNoErrors();

        $preferences = $user->preferences()->firstOrFail()->preferences;

        $this->assertSame('light', $preferences['theme']);
        $this->assertSame('Asia/Makassar', $preferences['timezone']);
        $this->assertSame(150, $preferences['daily_goal_minutes']);
        $this->assertFalse($preferences['reminder_categories']['weekly_insight']);
        $this->assertTrue($preferences['reminder_categories']['daily_check_in']);
    }

    public function test_invalid_preferences_are_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['theme' => 'neon'])
            ->assertSessionHasErrors('theme');

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['timezone' => 'Mars/Olympus'])
            ->assertSessionHasErrors('timezone');

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['daily_goal_minutes' => 1])
            ->assertSessionHasErrors('daily_goal_minutes');

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['preferred_break_duration' => 999])
            ->assertSessionHasErrors('preferred_break_duration');

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['daily_screen_time_limit_minutes' => 0])
            ->assertSessionHasErrors('daily_screen_time_limit_minutes');

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['daily_check_in_time' => '25:99'])
            ->assertSessionHasErrors('daily_check_in_time');

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'reminder_categories' => ['unknown_key' => true],
            ])
            ->assertSessionHasErrors('reminder_categories');
    }

    public function test_preferences_are_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        UserPreference::factory()->for($other)->create([
            'preferences' => ['theme' => 'dark'],
        ]);

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'theme' => 'light',
                'timezone' => 'Asia/Jakarta',
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(
            'dark',
            $other->preferences()->firstOrFail()->preferences['theme'],
        );
        $this->assertSame(
            'light',
            $user->preferences()->firstOrFail()->preferences['theme'],
        );
    }

    public function test_quiet_hours_are_saved_and_reloaded_from_the_profile_page(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '22:00',
                'quiet_hours_end' => '07:00',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $stored = $user->preferences()->firstOrFail()->preferences;

        $this->assertTrue($stored['quiet_hours_enabled']);
        $this->assertSame('22:00', $stored['quiet_hours_start']);
        $this->assertSame('07:00', $stored['quiet_hours_end']);

        $this->actingAs($user)
            ->get(route('profile.demo'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('preferences.quiet_hours_enabled', true)
                ->where('preferences.quiet_hours_start', '22:00')
                ->where('preferences.quiet_hours_end', '07:00'));
    }

    public function test_quiet_hours_validate_time_format_and_require_times_when_enabled(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '',
                'quiet_hours_end' => '',
            ])
            ->assertSessionHasErrors(['quiet_hours_start', 'quiet_hours_end']);

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'quiet_hours_enabled' => true,
            ])
            ->assertSessionHasErrors(['quiet_hours_start', 'quiet_hours_end']);

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'quiet_hours_start' => '25:00',
                'quiet_hours_end' => 'noon',
            ])
            ->assertSessionHasErrors(['quiet_hours_start', 'quiet_hours_end']);

        $this->assertDatabaseCount('user_preferences', 0);
    }

    public function test_partial_preference_updates_do_not_clear_quiet_hours(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch(route('preferences.update'), [
            'quiet_hours_enabled' => true,
            'quiet_hours_start' => '23:15',
            'quiet_hours_end' => '06:45',
        ])->assertSessionHasNoErrors();

        $this->actingAs($user)
            ->patch(route('preferences.update'), ['theme' => 'dark'])
            ->assertSessionHasNoErrors();

        $preferences = $user->preferences()->firstOrFail()->preferences;

        $this->assertTrue($preferences['quiet_hours_enabled']);
        $this->assertSame('23:15', $preferences['quiet_hours_start']);
        $this->assertSame('06:45', $preferences['quiet_hours_end']);
    }

    public function test_quiet_hours_recognise_normal_and_overnight_ranges(): void
    {
        $user = User::factory()->create();
        $service = app(PreferenceService::class);

        $service->updateFor($user, [
            'quiet_hours_enabled' => true,
            'quiet_hours_start' => '22:00',
            'quiet_hours_end' => '07:00',
        ]);

        $overnight = $service->for($user->fresh());

        $this->assertTrue($service->isQuietHoursFor(
            $overnight,
            CarbonImmutable::parse('2026-12-14 23:30:00', 'Asia/Jakarta'),
        ));
        $this->assertTrue($service->isQuietHoursFor(
            $overnight,
            CarbonImmutable::parse('2026-12-15 06:59:00', 'Asia/Jakarta'),
        ));
        $this->assertFalse($service->isQuietHoursFor(
            $overnight,
            CarbonImmutable::parse('2026-12-15 07:00:00', 'Asia/Jakarta'),
        ));

        $service->updateFor($user, [
            'quiet_hours_start' => '12:00',
            'quiet_hours_end' => '14:00',
        ]);

        $sameDay = $service->for($user->fresh());

        $this->assertTrue($service->isQuietHoursFor(
            $sameDay,
            CarbonImmutable::parse('2026-12-14 12:00:00', 'Asia/Jakarta'),
        ));
        $this->assertTrue($service->isQuietHoursFor(
            $sameDay,
            CarbonImmutable::parse('2026-12-14 13:59:00', 'Asia/Jakarta'),
        ));
        $this->assertFalse($service->isQuietHoursFor(
            $sameDay,
            CarbonImmutable::parse('2026-12-14 14:00:00', 'Asia/Jakarta'),
        ));
    }

    public function test_quiet_hours_normalize_corrupt_stored_times_to_safe_defaults(): void
    {
        $user = User::factory()->create();

        UserPreference::factory()->for($user)->create([
            'preferences' => [
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => 'not-a-time',
                'quiet_hours_end' => '',
            ],
        ]);

        $preferences = app(PreferenceService::class)->for($user);

        $this->assertSame('22:00', $preferences['quiet_hours_start']);
        $this->assertSame('07:00', $preferences['quiet_hours_end']);
    }
}
