<?php

namespace Tests\Feature;

use App\Models\DailyCheckIn;
use App\Models\User;
use App\Models\UserChallenge;
use App\Services\PreferenceService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfilePageTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_update_the_profile_page(): void
    {
        $this->patch(route('profile.details.update'), [
            'name' => 'Tamu',
        ])->assertRedirect(route('login'));

        $this->assertDatabaseCount('users', 0);
    }

    public function test_user_can_persist_profile_and_account_details(): void
    {
        $user = User::factory()->create([
            'name' => 'Nama Lama',
            'email' => 'lama@example.com',
        ]);

        $response = $this->actingAs($user)->patch(route('profile.details.update'), [
            'name' => 'Nama Baru',
            'email' => 'baru@example.com',
            'phone' => '+628123456789',
            'focus' => 'Menjaga energi kerja',
            'goal' => 'Produktivitas harian',
            'reminder_time' => '21.00',
            'hobby' => 'Explore',
            'age' => 21,
            'height' => 170,
            'weight' => 60,
        ]);

        $response->assertRedirect();
        $response->assertSessionHasNoErrors();

        $user->refresh();

        $this->assertSame('Nama Baru', $user->name);
        $this->assertSame('baru@example.com', $user->email);

        $stored = $user->preferences()->firstOrFail()->preferences['profile_details'];

        $this->assertSame('+628123456789', $stored['phone']);
        $this->assertSame('Menjaga energi kerja', $stored['focus']);
        $this->assertSame('Produktivitas harian', $stored['goal']);
        $this->assertSame('21.00', $stored['reminder_time']);
        $this->assertSame('Explore', $stored['hobby']);
        $this->assertSame(21, $stored['age']);
        $this->assertSame(170, $stored['height']);
        $this->assertSame(60, $stored['weight']);

        $this->actingAs($user)
            ->get(route('profile.demo'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('profile')
                ->where('account.name', 'Nama Baru')
                ->where('account.email', 'baru@example.com')
                ->where('profileDetails.phone', '+628123456789')
                ->where('profileDetails.focus', 'Menjaga energi kerja')
                ->where('profileDetails.age', 21)
                ->where('profileDetails.height', 170)
                ->where('profileDetails.weight', 60));
    }

    public function test_profile_update_merges_details_without_wiping_preferences(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'focus' => 'Fokus awal',
            'age' => 20,
        ])->assertSessionHasNoErrors();

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'phone' => '+62811111111',
        ])->assertSessionHasNoErrors();

        $details = app(PreferenceService::class)->profileDetailsFor($user->fresh());

        $this->assertSame('Fokus awal', $details['focus']);
        $this->assertSame(20, $details['age']);
        $this->assertSame('+62811111111', $details['phone']);

        $this->actingAs($user)->patch(route('preferences.update'), [
            'theme' => 'dark',
        ])->assertSessionHasNoErrors();

        $details = app(PreferenceService::class)->profileDetailsFor($user->fresh());

        $this->assertSame('Fokus awal', $details['focus']);
        $this->assertSame('+62811111111', $details['phone']);
        $this->assertSame(
            'dark',
            $user->preferences()->firstOrFail()->preferences['theme'],
        );
    }

    public function test_partial_account_updates_do_not_clear_other_fields(): void
    {
        $user = User::factory()->create([
            'name' => 'Nama Tetap',
            'email' => 'tetap@example.com',
        ]);

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'phone' => '+628123450000',
        ])->assertSessionHasNoErrors();

        $this->assertSame('tetap@example.com', $user->fresh()->email);
        $this->assertSame(
            '+628123450000',
            app(PreferenceService::class)->profileDetailsFor($user->fresh())['phone'],
        );

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'email' => 'email-baru@example.com',
        ])->assertSessionHasNoErrors();

        $user->refresh();

        $this->assertSame('email-baru@example.com', $user->email);
        $this->assertSame('Nama Tetap', $user->name);
        $this->assertSame(
            '+628123450000',
            app(PreferenceService::class)->profileDetailsFor($user)['phone'],
        );
    }

    public function test_profile_update_validates_unique_email_and_ranges(): void
    {
        User::factory()->create(['email' => 'terpakai@example.com']);
        $user = User::factory()->create(['email' => 'sendiri@example.com']);

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'email' => 'terpakai@example.com',
        ])->assertSessionHasErrors('email');

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'age' => 0,
            'height' => 999,
            'weight' => 0,
        ])->assertSessionHasErrors(['age', 'height', 'weight']);

        $this->actingAs($user)->patch(route('profile.details.update'), [
            'email' => 'sendiri@example.com',
        ])->assertSessionHasNoErrors();

        $this->assertSame('sendiri@example.com', $user->fresh()->email);
    }

    public function test_profile_stats_are_computed_from_real_user_data_in_the_users_timezone(): void
    {
        $user = User::factory()->create([
            'created_at' => CarbonImmutable::parse('2026-10-15 10:00:00'),
        ]);

        $this->actingAs($user)->patch(route('preferences.update'), [
            'timezone' => 'America/Los_Angeles',
        ])->assertSessionHasNoErrors();

        foreach (['2026-12-18', '2026-12-17', '2026-12-16'] as $date) {
            DailyCheckIn::factory()->for($user)->create([
                'check_in_date' => $date,
            ]);
        }

        UserChallenge::factory()->for($user)->completed()->count(2)->create();
        UserChallenge::factory()->for($user)->count(1)->create();

        $this->travelTo(CarbonImmutable::parse('2026-12-17 18:00:00', 'UTC'));

        try {
            $this->actingAs($user)
                ->get(route('profile.demo'))
                ->assertOk()
                ->assertInertia(fn ($page) => $page
                    ->component('profile')
                    ->where('account.stats.streakDays', 2)
                    ->where('account.stats.consistency', 7)
                    ->where('account.stats.challenges', 2)
                    ->where('account.joinedLabel', 'Oktober 2026'));
        } finally {
            $this->travelBack();
        }
    }

    private function assertProfileStats(
        User $user,
        int $streakDays,
        int $consistency,
        int $challenges,
    ): void {
        $this->actingAs($user)
            ->get(route('profile.demo'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('profile')
                ->where('account.stats.streakDays', $streakDays)
                ->where('account.stats.consistency', $consistency)
                ->where('account.stats.challenges', $challenges));
    }

    public function test_new_user_without_data_gets_zero_profile_stats(): void
    {
        $user = User::factory()->create();

        $this->assertProfileStats($user, 0, 0, 0);
    }

    public function test_consecutive_check_ins_produce_the_expected_streak(): void
    {
        $user = User::factory()->create();

        $this->travelTo(CarbonImmutable::parse('2026-12-20 10:00:00', 'Asia/Jakarta'));

        try {
            foreach (['2026-12-20', '2026-12-19', '2026-12-18'] as $date) {
                DailyCheckIn::factory()->for($user)->create([
                    'check_in_date' => $date,
                ]);
            }

            $this->assertProfileStats($user, 3, 10, 0);
        } finally {
            $this->travelBack();
        }
    }

    public function test_broken_check_in_sequence_resets_the_streak(): void
    {
        $user = User::factory()->create();

        $this->travelTo(CarbonImmutable::parse('2026-12-20 10:00:00', 'Asia/Jakarta'));

        try {
            foreach (['2026-12-20', '2026-12-19', '2026-12-17', '2026-12-16'] as $date) {
                DailyCheckIn::factory()->for($user)->create([
                    'check_in_date' => $date,
                ]);
            }

            $this->assertProfileStats($user, 2, 13, 0);
        } finally {
            $this->travelBack();
        }
    }

    public function test_future_check_ins_are_excluded_from_profile_stats(): void
    {
        $user = User::factory()->create();

        $this->travelTo(CarbonImmutable::parse('2026-12-20 10:00:00', 'Asia/Jakarta'));

        try {
            foreach (['2026-12-20', '2026-12-21', '2026-12-22'] as $date) {
                DailyCheckIn::factory()->for($user)->create([
                    'check_in_date' => $date,
                ]);
            }

            $this->assertProfileStats($user, 1, 3, 0);
        } finally {
            $this->travelBack();
        }
    }

    public function test_user_without_completed_challenges_gets_zero_challenges(): void
    {
        $user = User::factory()->create();
        UserChallenge::factory()->for($user)->count(2)->create();

        $this->assertProfileStats($user, 0, 0, 0);
    }

    public function test_user_with_completed_challenges_counts_only_completed_ones(): void
    {
        $user = User::factory()->create();
        UserChallenge::factory()->for($user)->completed()->count(3)->create();
        UserChallenge::factory()->for($user)->count(2)->create();

        $this->assertProfileStats($user, 0, 0, 3);
    }

    public function test_profile_stats_are_isolated_between_users(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-20 10:00:00', 'Asia/Jakarta'));

        try {
            $first = User::factory()->create();
            $second = User::factory()->create();

            foreach (['2026-12-20', '2026-12-19'] as $date) {
                DailyCheckIn::factory()->for($first)->create([
                    'check_in_date' => $date,
                ]);
            }
            DailyCheckIn::factory()->for($second)->create([
                'check_in_date' => '2026-12-20',
            ]);
            UserChallenge::factory()->for($first)->completed()->count(2)->create();
            UserChallenge::factory()->for($second)->completed()->count(1)->create();

            $this->assertProfileStats($first, 2, 7, 2);
            $this->assertProfileStats($second, 1, 3, 1);
            $this->assertProfileStats(
                User::factory()->create(),
                0,
                0,
                0,
            );
        } finally {
            $this->travelBack();
        }
    }

    public function test_same_instant_uses_each_users_timezone_for_profile_stats(): void
    {
        $this->travelTo(CarbonImmutable::parse('2026-12-17 18:00:00', 'UTC'));

        try {
            $jakarta = User::factory()->create();
            $losAngeles = User::factory()->create();

            $this->actingAs($jakarta)->patch(route('preferences.update'), [
                'timezone' => 'Asia/Jakarta',
            ])->assertSessionHasNoErrors();
            $this->actingAs($losAngeles)->patch(route('preferences.update'), [
                'timezone' => 'America/Los_Angeles',
            ])->assertSessionHasNoErrors();

            foreach ([$jakarta, $losAngeles] as $user) {
                foreach (['2026-12-17', '2026-12-18'] as $date) {
                    DailyCheckIn::factory()->for($user)->create([
                        'check_in_date' => $date,
                    ]);
                }
            }

            // Jakarta is already 18 Dec (streak 2); Los Angeles is still 17 Dec,
            // so the 18 Dec row is treated as future and excluded (streak 1).
            $this->assertProfileStats($jakarta, 2, 7, 0);
            $this->assertProfileStats($losAngeles, 1, 3, 0);
        } finally {
            $this->travelBack();
        }
    }
}
