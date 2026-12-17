<?php

namespace Tests\Feature;

use App\Enums\NotificationCategory;
use App\Models\PushSubscription;
use App\Models\User;
use App\Models\UserPreference;
use App\Notifications\SeimbaNotification;
use App\Services\PreferenceService;
use App\Services\WebPushService;
use Carbon\CarbonImmutable;
use GuzzleHttp\Psr7\Response;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Mockery;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use RuntimeException;
use Tests\TestCase;

class WebPushDeliveryTest extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/seimba-delivery-endpoint';

    private const P256DH = 'BP83wiFjhBnLolczizjhcMPawHoTJ41Lmuz_rN5B6DSG4tqz4g7OxODMsNIgSyAl_l2KDFGKYZRKWnWmmCqWHZA';

    private const AUTH = '7sSTb63M48m_XJbhBemJbg';

    private const VAPID_PUBLIC = 'BDb78121IK28Tj854sYWm6widg2i_z4uPACGnZRE8n4XgFbuxjq1nodanCkeb642vCO_nWZ02cMJ2bYCaJI818c';

    private const VAPID_PRIVATE = 'K_ZTx9jftnXow1gkQFhionIsObyWHU2SybnpMs3fR0E';

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('services.webpush.public_key', self::VAPID_PUBLIC);
        config()->set('services.webpush.private_key', self::VAPID_PRIVATE);
        config()->set('services.webpush.subject', 'mailto:test@example.com');
        config()->set('services.webpush.max_failures', 5);
    }

    private function subscriptionFor(User $user): PushSubscription
    {
        return PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
            'content_encoding' => 'aes128gcm',
        ]);
    }

    private function notification(): SeimbaNotification
    {
        $notification = new SeimbaNotification(
            category: NotificationCategory::Tasks,
            title: 'Tugas rahasia milik pengguna',
            message: 'Detail tugas yang tidak boleh tampil di layar kunci.',
            actionUrl: '/task-planner',
            icon: 'list-todo',
            dedupeKey: 'delivery-test',
        );
        $notification->id = 'notification-test-id';

        return $notification;
    }

    private function service(RecordingHttpClient $client): WebPushService
    {
        return new WebPushService(app(PreferenceService::class), $client);
    }

    public function test_successful_delivery_marks_the_subscription_as_used(): void
    {
        $user = User::factory()->create();
        $subscription = $this->subscriptionFor($user);
        $client = new RecordingHttpClient(201);

        $this->service($client)->send($user, $this->notification());

        $subscription->refresh();

        $this->assertCount(1, $client->requests);
        $this->assertNotNull($subscription->last_used_at);
        $this->assertSame(0, $subscription->failure_count);
        $this->assertNull($subscription->last_failure_at);
        $this->assertSame(
            'aes128gcm',
            $client->requests[0]->getHeaderLine('Content-Encoding'),
        );
    }

    public function test_expired_subscription_is_removed_after_a_410_response(): void
    {
        $user = User::factory()->create();
        $this->subscriptionFor($user);
        $client = new RecordingHttpClient(410);

        $this->service($client)->send($user, $this->notification());

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    public function test_failed_delivery_is_counted_and_removed_after_the_limit(): void
    {
        config()->set('services.webpush.max_failures', 2);

        $user = User::factory()->create();
        $subscription = $this->subscriptionFor($user);
        $client = new RecordingHttpClient(500);

        $service = $this->service($client);
        $service->send($user, $this->notification());

        $subscription->refresh();
        $this->assertSame(1, $subscription->failure_count);
        $this->assertNotNull($subscription->last_failure_at);

        $service->send($user, $this->notification());

        $this->assertDatabaseCount('push_subscriptions', 0);
    }

    public function test_transport_failure_never_breaks_the_notification_pipeline(): void
    {
        $user = User::factory()->create();
        $subscription = $this->subscriptionFor($user);
        $client = new RecordingHttpClient(201, new RuntimeException('timeout'));

        $this->service($client)->send($user, $this->notification());

        $subscription->refresh();

        $this->assertSame(1, $subscription->failure_count);
    }

    public function test_disabled_push_does_not_send_any_request(): void
    {
        config()->set('services.webpush.private_key', null);

        $user = User::factory()->create();
        $this->subscriptionFor($user);
        $client = new RecordingHttpClient(201);

        $this->service($client)->send($user, $this->notification());

        $this->assertCount(0, $client->requests);
    }

    public function test_user_with_reminders_disabled_does_not_receive_push(): void
    {
        $user = User::factory()->create();

        UserPreference::create([
            'user_id' => $user->id,
            'preferences' => ['notifications' => false],
        ]);

        $this->subscriptionFor($user);
        $client = new RecordingHttpClient(201);

        $this->service($client)->send($user, $this->notification());

        $this->assertCount(0, $client->requests);
    }

    public function test_user_without_subscriptions_does_not_send_any_request(): void
    {
        $user = User::factory()->create();
        $client = new RecordingHttpClient(201);

        $this->service($client)->send($user, $this->notification());

        $this->assertCount(0, $client->requests);
    }

    public function test_notification_channel_still_creates_the_database_notification(): void
    {
        $user = User::factory()->create();

        $this->mock(WebPushService::class)
            ->shouldReceive('send')
            ->once()
            ->with($user, Mockery::type(SeimbaNotification::class));

        $user->notify($this->notification());

        $this->assertDatabaseCount('notifications', 1);
        $this->assertTrue($user->notifications()->exists());
    }

    public function test_push_payload_never_contains_sensitive_notification_details(): void
    {
        $service = app(WebPushService::class);
        $payload = $service->payloadFor($this->notification());
        $encoded = json_encode($payload);

        $this->assertSame('SEIMBA', $payload['title']);
        $this->assertSame(
            'Ada pengingat baru di SEIMBA. Buka aplikasi untuk melihat detail.',
            $payload['body'],
        );
        $this->assertSame('/task-planner', $payload['url']);
        $this->assertSame('seimba-notification-test-id', $payload['tag']);
        $this->assertIsString($encoded);
        $this->assertStringNotContainsString('Tugas rahasia', $encoded);
        $this->assertStringNotContainsString('Detail tugas', $encoded);
    }

    public function test_notification_click_urls_are_internal_only(): void
    {
        $service = app(WebPushService::class);

        $this->assertSame('/task-planner', $service->safeUrl('/task-planner'));
        $this->assertSame('/notifications', $service->safeUrl(null));
        $this->assertSame('/notifications', $service->safeUrl(''));
        $this->assertSame('/notifications', $service->safeUrl('//evil.example'));
        $this->assertSame('/notifications', $service->safeUrl('https://evil.example'));
        $this->assertSame('/notifications', $service->safeUrl('/\\evil.example'));
        $this->assertSame('/notifications', $service->safeUrl("/task-planner\nSet-Cookie: x"));
    }

    public function test_quiet_hours_suppress_web_push_and_resume_after_the_end_time(): void
    {
        $user = User::factory()->create();

        UserPreference::create([
            'user_id' => $user->id,
            'preferences' => [
                'timezone' => 'Asia/Jakarta',
                'notifications' => true,
                'reminder_enabled' => true,
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '22:00',
                'quiet_hours_end' => '07:00',
            ],
        ]);

        $this->subscriptionFor($user);
        $client = new RecordingHttpClient(201);
        $service = $this->service($client);

        $this->travelTo(CarbonImmutable::parse('2026-12-14 23:30:00', 'Asia/Jakarta'));

        try {
            $service->send($user, $this->notification());
            $this->assertCount(0, $client->requests);
        } finally {
            $this->travelBack();
        }

        $this->travelTo(CarbonImmutable::parse('2026-12-15 07:00:00', 'Asia/Jakarta'));

        try {
            $service->send($user, $this->notification());
            $this->assertCount(1, $client->requests);
        } finally {
            $this->travelBack();
        }
    }
}

class RecordingHttpClient implements ClientInterface
{
    /** @var list<RequestInterface> */
    public array $requests = [];

    public function __construct(
        private readonly int $status,
        private readonly ?\Throwable $exception = null,
    ) {}

    public function sendRequest(RequestInterface $request): ResponseInterface
    {
        $this->requests[] = $request;

        if ($this->exception !== null) {
            throw $this->exception;
        }

        return new Response($this->status);
    }
}
