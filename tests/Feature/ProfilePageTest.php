<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\PreferenceService;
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
}
