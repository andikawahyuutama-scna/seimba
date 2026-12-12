<?php

namespace Tests\Feature;

use App\Models\Activity;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\DailyCheckIn;
use App\Models\PointsTransaction;
use App\Models\Recommendation;
use App\Models\ScreenTimeEntry;
use App\Models\Task;
use App\Models\User;
use App\Models\UserDataConsent;
use App\Services\PrivacyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrivacyCenterTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_from_the_privacy_center(): void
    {
        $this->get(route('privacy.index'))->assertRedirect(route('login'));
        $this->get(route('privacy.export'))->assertRedirect(route('login'));
    }

    public function test_unverified_users_cannot_access_privacy_endpoints(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->get(route('privacy.index'))
            ->assertRedirect(route('verification.notice'));
        $this->actingAs($user)
            ->get(route('privacy.export'))
            ->assertRedirect(route('verification.notice'));
        $this->actingAs($user)
            ->delete(route('privacy.ai-conversations.destroy'))
            ->assertRedirect(route('verification.notice'));
    }

    public function test_privacy_page_lists_every_category_with_description_and_version(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('privacy.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('privacy')
                ->has('consents', count(PrivacyService::CATEGORIES))
                ->has('categories', count(PrivacyService::CATEGORIES))
                ->has('consents.0.description')
                ->has('consents.0.version')
                ->has('consents.0.consentedAt')
                ->has('consents.0.revokedAt')
                ->has('categories.0.description')
                ->where('aiConversationCount', 0));
    }

    public function test_consent_changes_are_reflected_with_timestamps_and_versions(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [
                'is_allowed' => true,
            ])
            ->assertOk()
            ->assertJsonPath('consent.allowed', true)
            ->assertJsonPath('consent.version', config('services.ai.consent_version'));

        $consent = UserDataConsent::query()
            ->where('user_id', $user->id)
            ->where('data_category', 'mood')
            ->firstOrFail();

        $this->assertNotNull($consent->consented_at);
        $this->assertSame(config('services.ai.consent_version'), $consent->consent_version);

        $this->actingAs($user)
            ->get(route('privacy.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('consents.0.category', 'mood')
                ->where('consents.0.allowed', true)
                ->has('consents.0.consentedAt')
                ->where('consents.0.version', config('services.ai.consent_version')));

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [
                'is_allowed' => false,
            ])
            ->assertOk()
            ->assertJsonPath('consent.allowed', false);

        $this->assertNotNull($consent->fresh()->revoked_at);
    }

    public function test_export_is_not_cacheable(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('privacy.export'))
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertHeader('Pragma', 'no-cache')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
    }

    public function test_export_returns_only_the_authenticated_users_data(): void
    {
        $user = User::factory()->create(['name' => 'Pemilik Data']);
        $other = User::factory()->create(['name' => 'Orang Lain']);

        Task::factory()->for($user)->create(['title' => 'Tugas milik sendiri']);
        Task::factory()->for($other)->create(['title' => 'Tugas orang lain']);
        DailyCheckIn::factory()->for($user)->create(['check_in_date' => '2026-12-01']);
        ScreenTimeEntry::factory()->for($user)->create(['recorded_date' => '2026-12-01']);
        AiConversation::query()->create([
            'user_id' => $user->id,
            'title' => 'Percakapan sendiri',
        ]);

        $response = $this->actingAs($user)->get(route('privacy.export'));

        $response->assertOk()
            ->assertHeader('Content-Disposition');

        $payload = $response->json();

        $this->assertSame('Pemilik Data', $payload['account']['name']);
        $this->assertSame($user->email, $payload['account']['email']);
        $this->assertSame('Tugas milik sendiri', $payload['tasks'][0]['title']);
        $this->assertCount(1, $payload['tasks']);
        $this->assertCount(1, $payload['checkIns']);
        $this->assertCount(1, $payload['screenTimeEntries']);
        $this->assertSame('Percakapan sendiri', $payload['aiConversations'][0]['title']);

        $this->assertArrayNotHasKey('password', $payload['account']);
        $this->assertArrayNotHasKey('remember_token', $payload['account']);
        $this->assertArrayNotHasKey('two_factor_secret', $payload['account']);
        $this->assertArrayNotHasKey('two_factor_recovery_codes', $payload['account']);
    }

    public function test_export_includes_activity_points_and_recommendation_data(): void
    {
        $user = User::factory()->create();

        Activity::factory()->for($user)->create([
            'activity_type' => 'focus',
            'title' => 'Sesi fokus',
            'is_offline' => false,
        ]);

        PointsTransaction::factory()->for($user)->create([
            'transaction_type' => 'earn',
            'amount' => 25,
        ]);

        Recommendation::factory()->for($user)->create([
            'title' => 'Rekomendasi personal',
        ]);

        $payload = $this->actingAs($user)
            ->get(route('privacy.export'))
            ->assertOk()
            ->json();

        $this->assertSame('focus', $payload['activities'][0]['activityType']);
        $this->assertSame('earn', $payload['points'][0]['type']);
        $this->assertSame(25, $payload['points'][0]['amount']);
        $this->assertSame(
            'Rekomendasi personal',
            $payload['recommendations'][0]['title'],
        );
        $this->assertSame(
            'positive_habit',
            $payload['recommendations'][0]['type'],
        );
    }

    public function test_export_never_contains_other_users_conversations(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        AiConversation::query()->create([
            'user_id' => $other->id,
            'title' => 'Rahasia orang lain',
        ]);

        $payload = $this->actingAs($user)
            ->get(route('privacy.export'))
            ->assertOk()
            ->json();

        $this->assertSame([], $payload['aiConversations']);
    }

    public function test_user_can_delete_all_of_their_ai_conversations(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $own = AiConversation::query()->create([
            'user_id' => $user->id,
            'title' => 'Milik sendiri',
        ]);
        AiMessage::query()->create([
            'conversation_id' => $own->id,
            'role' => 'user',
            'content' => 'Halo',
        ]);
        $otherConversation = AiConversation::query()->create([
            'user_id' => $other->id,
            'title' => 'Milik orang lain',
        ]);

        $this->actingAs($user)
            ->delete(route('privacy.ai-conversations.destroy'))
            ->assertRedirect();

        $this->assertDatabaseMissing('ai_conversations', ['id' => $own->id]);
        $this->assertDatabaseMissing('ai_messages', ['conversation_id' => $own->id]);
        $this->assertDatabaseHas('ai_conversations', ['id' => $otherConversation->id]);
    }

    public function test_privacy_page_reports_ai_conversation_count_for_the_owner(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        AiConversation::query()->create(['user_id' => $user->id, 'title' => 'Satu']);
        AiConversation::query()->create(['user_id' => $other->id, 'title' => 'Dua']);
        AiConversation::query()->create(['user_id' => $other->id, 'title' => 'Tiga']);

        $this->actingAs($user)
            ->get(route('privacy.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('aiConversationCount', 1));
    }

    public function test_account_deletion_requires_the_current_password(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'wrong-password'])
            ->assertSessionHasErrors('password');

        $this->assertDatabaseHas('users', ['id' => $user->id]);

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertRedirect('/');

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertGuest();
    }
}
