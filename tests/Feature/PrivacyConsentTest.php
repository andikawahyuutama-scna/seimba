<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserDataConsent;
use App\Services\PrivacyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PrivacyConsentTest extends TestCase
{
    use RefreshDatabase;

    private function privacy(): PrivacyService
    {
        return app(PrivacyService::class);
    }

    public function test_all_supported_categories_are_denied_by_default(): void
    {
        $user = User::factory()->create();

        foreach (array_keys(PrivacyService::CATEGORIES) as $category) {
            $this->assertFalse(
                $this->privacy()->isAllowed($user, $category),
                "Category {$category} must be denied by default.",
            );
        }

        $this->assertSame([], $this->privacy()->allowedCategories($user));

        $state = $this->privacy()->consentStateFor($user);

        $this->assertCount(count(PrivacyService::CATEGORIES), $state);
        $this->assertTrue(collect($state)->every(
            fn (array $entry): bool => $entry['allowed'] === false,
        ));
    }

    public function test_unknown_categories_are_never_allowed(): void
    {
        $user = User::factory()->create();

        UserDataConsent::query()->create([
            'user_id' => $user->id,
            'data_category' => 'passwords',
            'is_allowed' => true,
            'consented_at' => now(),
        ]);

        $this->assertFalse($this->privacy()->isAllowed($user, 'passwords'));
        $this->assertSame([], $this->privacy()->allowedCategories($user));
    }

    public function test_consent_requires_a_timestamp_and_no_revocation(): void
    {
        $user = User::factory()->create();

        UserDataConsent::query()->create([
            'user_id' => $user->id,
            'data_category' => 'mood',
            'is_allowed' => true,
            'consented_at' => null,
            'revoked_at' => null,
        ]);

        $this->assertFalse($this->privacy()->isAllowed($user, 'mood'));

        $user->userDataConsents()->update([
            'consented_at' => now(),
            'revoked_at' => now(),
        ]);

        $this->assertFalse($this->privacy()->isAllowed($user, 'mood'));
    }

    public function test_user_can_grant_and_revoke_consent_through_the_endpoint(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [
                'is_allowed' => true,
            ])
            ->assertOk()
            ->assertJsonPath('consent.allowed', true)
            ->assertJsonPath('consent.category', 'mood');

        $this->assertDatabaseHas('user_data_consents', [
            'user_id' => $user->id,
            'data_category' => 'mood',
            'is_allowed' => true,
        ]);

        $consent = UserDataConsent::query()
            ->where('user_id', $user->id)
            ->where('data_category', 'mood')
            ->firstOrFail();

        $this->assertNotNull($consent->consented_at);
        $this->assertNull($consent->revoked_at);
        $this->assertTrue($this->privacy()->isAllowed($user, 'mood'));

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [
                'is_allowed' => false,
            ])
            ->assertOk()
            ->assertJsonPath('consent.allowed', false);

        $consent->refresh();

        $this->assertFalse($consent->is_allowed);
        $this->assertNotNull($consent->revoked_at);
        $this->assertFalse($this->privacy()->isAllowed($user, 'mood'));
    }

    public function test_consent_updates_are_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        UserDataConsent::query()->create([
            'user_id' => $other->id,
            'data_category' => 'mood',
            'is_allowed' => true,
            'consented_at' => now(),
        ]);

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [
                'is_allowed' => false,
            ])
            ->assertOk();

        $this->assertTrue($this->privacy()->isAllowed($other, 'mood'));
        $this->assertFalse($this->privacy()->isAllowed($user, 'mood'));
    }

    public function test_consent_payload_is_validated(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('is_allowed');

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'mood'), [
                'is_allowed' => 'not-a-boolean',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('is_allowed');
    }

    public function test_unknown_consent_category_returns_a_validation_error(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patchJson(route('privacy.consents.update', 'passwords'), [
                'is_allowed' => true,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('category');
    }

    public function test_consent_listing_returns_categories_and_state(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->getJson(route('privacy.consents.index'))
            ->assertOk()
            ->assertJsonCount(count(PrivacyService::CATEGORIES), 'consents')
            ->assertJsonStructure([
                'consents' => [['category', 'label', 'allowed', 'consentedAt', 'revokedAt']],
                'categories',
            ]);
    }
}
