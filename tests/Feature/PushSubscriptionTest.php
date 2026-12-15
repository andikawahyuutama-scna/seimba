<?php

namespace Tests\Feature;

use App\Models\PushSubscription;
use App\Models\User;
use App\Services\PersonalDataExportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PushSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/seimba-test-endpoint';

    private const OTHER_ENDPOINT = 'https://updates.push.services.mozilla.com/wpush/v2/seimba-test-endpoint';

    private const P256DH = 'BP83wiFjhBnLolczizjhcMPawHoTJ41Lmuz_rN5B6DSG4tqz4g7OxODMsNIgSyAl_l2KDFGKYZRKWnWmmCqWHZA';

    private const AUTH = '7sSTb63M48m_XJbhBemJbg';

    private const VAPID_PUBLIC = 'BDb78121IK28Tj854sYWm6widg2i_z4uPACGnZRE8n4XgFbuxjq1nodanCkeb642vCO_nWZ02cMJ2bYCaJI818c';

    private const VAPID_PRIVATE = 'K_ZTx9jftnXow1gkQFhionIsObyWHU2SybnpMs3fR0E';

    /**
     * @return array{endpoint: string, keys: array{p256dh: string, auth: string}, contentEncoding: string}
     */
    private function payload(string $endpoint = self::ENDPOINT): array
    {
        return [
            'endpoint' => $endpoint,
            'keys' => [
                'p256dh' => self::P256DH,
                'auth' => self::AUTH,
            ],
            'contentEncoding' => 'aes128gcm',
        ];
    }

    private function configureVapid(): void
    {
        config()->set('services.webpush.public_key', self::VAPID_PUBLIC);
        config()->set('services.webpush.private_key', self::VAPID_PRIVATE);
        config()->set('services.webpush.subject', 'mailto:test@example.com');
    }

    public function test_guests_cannot_manage_push_subscriptions(): void
    {
        $this->get(route('push.subscriptions.index'))
            ->assertRedirect(route('login'));

        $this->post(route('push.subscriptions.store'), $this->payload())
            ->assertRedirect(route('login'));

        $this->delete(route('push.subscriptions.destroy'), ['endpoint' => self::ENDPOINT])
            ->assertRedirect(route('login'));

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    public function test_unverified_users_cannot_manage_push_subscriptions(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->post(route('push.subscriptions.store'), $this->payload())
            ->assertRedirect(route('verification.notice'));

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    public function test_user_can_register_a_browser_push_subscription(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('push.subscriptions.store'), $this->payload())
            ->assertCreated()
            ->assertJsonPath('subscription.endpoint', self::ENDPOINT);

        $this->assertDatabaseHas('push_subscriptions', [
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'content_encoding' => 'aes128gcm',
        ]);
    }

    public function test_repeated_subscription_updates_the_same_browser_row(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('push.subscriptions.store'), $this->payload())
            ->assertCreated();

        $this->actingAs($user)
            ->post(route('push.subscriptions.store'), $this->payload())
            ->assertCreated();

        $this->assertDatabaseCount('push_subscriptions', 1);
    }

    public function test_a_browser_endpoint_can_only_belong_to_one_user(): void
    {
        $first = User::factory()->create();
        $second = User::factory()->create();

        $this->actingAs($first)
            ->post(route('push.subscriptions.store'), $this->payload())
            ->assertCreated();

        $this->actingAs($second)
            ->post(route('push.subscriptions.store'), $this->payload())
            ->assertCreated();

        $this->assertDatabaseCount('push_subscriptions', 1);
        $this->assertDatabaseHas('push_subscriptions', [
            'user_id' => $second->id,
            'endpoint' => self::ENDPOINT,
        ]);
        $this->assertDatabaseMissing('push_subscriptions', [
            'user_id' => $first->id,
        ]);
    }

    public function test_push_subscription_payload_is_validated(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('push.subscriptions.store'), [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['endpoint', 'keys']);

        $this->actingAs($user)
            ->postJson(route('push.subscriptions.store'), [
                'endpoint' => 'http://insecure.example/push',
                'keys' => ['p256dh' => self::P256DH, 'auth' => self::AUTH],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['endpoint']);

        $this->actingAs($user)
            ->postJson(route('push.subscriptions.store'), [
                'endpoint' => self::ENDPOINT,
                'keys' => ['p256dh' => 'not a key!', 'auth' => self::AUTH],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['keys.p256dh']);

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    public function test_status_lists_only_the_current_users_subscriptions(): void
    {
        $this->configureVapid();
        $user = User::factory()->create();
        $other = User::factory()->create();

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
        ]);

        PushSubscription::create([
            'user_id' => $other->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::OTHER_ENDPOINT),
            'endpoint' => self::OTHER_ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
        ]);

        $response = $this->actingAs($user)
            ->getJson(route('push.subscriptions.index'))
            ->assertOk()
            ->assertJsonPath('enabled', true)
            ->assertJsonPath('vapidPublicKey', self::VAPID_PUBLIC)
            ->assertJsonCount(1, 'subscriptions')
            ->assertJsonPath('subscriptions.0.endpoint', self::ENDPOINT);

        $this->assertStringNotContainsString(self::VAPID_PRIVATE, $response->getContent());
        $this->assertStringNotContainsString(
            'privateKey',
            $response->getContent(),
        );
        $this->assertStringNotContainsString(
            self::AUTH,
            $response->getContent(),
        );
    }

    public function test_unsubscribe_only_removes_the_current_users_subscription(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
        ]);

        PushSubscription::create([
            'user_id' => $other->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::OTHER_ENDPOINT),
            'endpoint' => self::OTHER_ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
        ]);

        $this->actingAs($user)
            ->deleteJson(route('push.subscriptions.destroy'), [
                'endpoint' => self::OTHER_ENDPOINT,
            ])
            ->assertOk()
            ->assertJsonPath('removed', false);

        $this->assertDatabaseCount('push_subscriptions', 2);

        $this->actingAs($user)
            ->deleteJson(route('push.subscriptions.destroy'), [
                'endpoint' => self::ENDPOINT,
            ])
            ->assertOk()
            ->assertJsonPath('removed', true);

        $this->assertDatabaseMissing('push_subscriptions', [
            'user_id' => $user->id,
        ]);
        $this->assertDatabaseHas('push_subscriptions', [
            'user_id' => $other->id,
        ]);
    }

    public function test_logout_removes_the_users_push_subscriptions(): void
    {
        $user = User::factory()->create();

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
        ]);

        $this->actingAs($user)
            ->post(route('logout'))
            ->assertRedirect();

        $this->assertDatabaseMissing('push_subscriptions', [
            'user_id' => $user->id,
        ]);
    }

    public function test_account_deletion_cascades_to_push_subscriptions(): void
    {
        $user = User::factory()->create();

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
        ]);

        $user->delete();

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    public function test_export_includes_push_metadata_but_not_endpoint_or_keys(): void
    {
        $user = User::factory()->create();

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
            'user_agent' => 'Test Browser',
        ]);

        $export = app(PersonalDataExportService::class)->exportFor($user);
        $encoded = json_encode($export);

        $this->assertSame('fcm.googleapis.com', $export['pushSubscriptions'][0]['endpointHost']);
        $this->assertSame('Test Browser', $export['pushSubscriptions'][0]['userAgent']);
        $this->assertIsString($encoded);
        $this->assertStringNotContainsString(self::ENDPOINT, $encoded);
        $this->assertStringNotContainsString(self::AUTH, $encoded);
        $this->assertStringNotContainsString(self::P256DH, $encoded);
    }
}
