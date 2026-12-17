<?php

namespace App\Services;

use App\Models\PushSubscription;
use App\Models\User;
use App\Notifications\SeimbaNotification;
use GuzzleHttp\Client;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription as WebPushSubscription;
use Minishlink\WebPush\WebPush;
use Psr\Http\Client\ClientInterface;
use Throwable;

class WebPushService
{
    private const CONTENT_ENCODINGS = ['aes128gcm', 'aesgcm'];

    private const TTL_SECONDS = 2419200;

    public function __construct(
        private readonly PreferenceService $preferences,
        private readonly ?ClientInterface $httpClient = null,
    ) {}

    public function enabled(): bool
    {
        return $this->setting('public_key') !== ''
            && $this->setting('private_key') !== ''
            && $this->setting('subject') !== '';
    }

    public function publicKey(): ?string
    {
        if (! $this->enabled()) {
            return null;
        }

        return $this->setting('public_key');
    }

    /**
     * Store or refresh the browser subscription for the authenticated user.
     *
     * @param  array{endpoint: string, keys?: array{p256dh?: string, auth?: string}, contentEncoding?: string}  $subscription
     */
    public function subscribe(User $user, array $subscription, ?string $userAgent = null): PushSubscription
    {
        $endpoint = (string) $subscription['endpoint'];
        $endpointHash = PushSubscription::hashEndpoint($endpoint);
        $keys = is_array($subscription['keys'] ?? null) ? $subscription['keys'] : [];
        $contentEncoding = (string) ($subscription['contentEncoding'] ?? 'aes128gcm');

        if (! in_array($contentEncoding, self::CONTENT_ENCODINGS, true)) {
            $contentEncoding = 'aes128gcm';
        }

        return DB::transaction(function () use (
            $user,
            $endpoint,
            $endpointHash,
            $keys,
            $contentEncoding,
            $userAgent,
        ): PushSubscription {
            // A browser endpoint can only belong to one account. If another
            // user subscribed this browser first, hand ownership to the user
            // who is signed in now.
            PushSubscription::query()
                ->where('endpoint_hash', $endpointHash)
                ->where('user_id', '!=', $user->id)
                ->delete();

            return PushSubscription::query()->updateOrCreate(
                ['endpoint_hash' => $endpointHash],
                [
                    'user_id' => $user->id,
                    'endpoint' => $endpoint,
                    'public_key' => is_string($keys['p256dh'] ?? null) ? $keys['p256dh'] : null,
                    'auth_token' => is_string($keys['auth'] ?? null) ? $keys['auth'] : null,
                    'content_encoding' => $contentEncoding,
                    'user_agent' => $userAgent !== null
                        ? mb_substr($userAgent, 0, 255)
                        : null,
                    'failure_count' => 0,
                    'last_failure_at' => null,
                ],
            );
        });
    }

    public function unsubscribe(User $user, string $endpoint): bool
    {
        return $user->pushSubscriptions()
            ->where('endpoint_hash', PushSubscription::hashEndpoint($endpoint))
            ->delete() > 0;
    }

    /**
     * Send a generic lock-screen push for a newly created notification.
     *
     * Content is intentionally limited to a generic title and body. Details
     * remain inside the authenticated SEIMBA application.
     */
    public function send(User $user, SeimbaNotification $notification): void
    {
        if (! $this->enabled() || ! $this->preferences->remindersEnabled($user)) {
            return;
        }

        if ($this->preferences->isQuietHours($user, $notification->evaluatedAt)) {
            return;
        }

        $subscriptions = $user->pushSubscriptions()->get();

        if ($subscriptions->isEmpty()) {
            return;
        }

        $webPush = $this->makeWebPush();

        if ($webPush === null) {
            return;
        }

        $payload = json_encode($this->payloadFor($notification));

        if ($payload === false) {
            return;
        }

        foreach ($subscriptions as $subscription) {
            $this->deliver($webPush, $subscription, $payload);
        }
    }

    /**
     * @return array{title: string, body: string, url: string, tag: string}
     */
    public function payloadFor(SeimbaNotification $notification): array
    {
        $tag = $notification->id;

        if (! is_string($tag) || $tag === '') {
            $tag = $notification->dedupeKey ?? 'reminder';
        }

        return [
            'title' => 'SEIMBA',
            'body' => 'Ada pengingat baru di SEIMBA. Buka aplikasi untuk melihat detail.',
            'url' => $this->safeUrl($notification->actionUrl),
            'tag' => 'seimba-'.$tag,
        ];
    }

    /**
     * Only same-origin, root-relative paths are allowed in notification clicks.
     */
    public function safeUrl(?string $url): string
    {
        if ($url === null || $url === '') {
            return '/notifications';
        }

        if (
            ! str_starts_with($url, '/')
            || str_starts_with($url, '//')
            || str_contains($url, '\\')
            || preg_match('/[\x00-\x1F\x7F]/', $url) === 1
        ) {
            return '/notifications';
        }

        return $url;
    }

    private function deliver(WebPush $webPush, PushSubscription $subscription, string $payload): void
    {
        if ($subscription->public_key === null || $subscription->auth_token === null) {
            return;
        }

        try {
            $report = $webPush->sendOneNotification(
                WebPushSubscription::create([
                    'endpoint' => $subscription->endpoint,
                    'publicKey' => $subscription->public_key,
                    'authToken' => $subscription->auth_token,
                    'contentEncoding' => $subscription->content_encoding,
                ]),
                $payload,
                ['TTL' => self::TTL_SECONDS],
            );

            if ($report->isSuccess()) {
                $subscription->forceFill([
                    'last_used_at' => now(),
                    'last_failure_at' => null,
                    'failure_count' => 0,
                ])->save();

                return;
            }

            if ($report->isSubscriptionExpired()) {
                $subscription->delete();

                return;
            }

            $this->recordFailure($subscription, $report->getResponse()?->getStatusCode());
        } catch (Throwable $exception) {
            $this->recordFailure($subscription, null, $exception);
        }
    }

    private function recordFailure(
        PushSubscription $subscription,
        ?int $statusCode = null,
        ?Throwable $exception = null,
    ): void {
        try {
            $subscription->forceFill([
                'failure_count' => $subscription->failure_count + 1,
                'last_failure_at' => now(),
            ])->save();

            Log::warning('Web push delivery failed.', [
                'endpoint_hash' => $subscription->endpoint_hash,
                'status' => $statusCode,
                'exception' => $exception !== null ? $exception::class : null,
            ]);

            $maxFailures = max(1, (int) config('services.webpush.max_failures', 5));

            if ($subscription->failure_count >= $maxFailures) {
                $subscription->delete();
            }
        } catch (Throwable $recordingException) {
            // A push failure must never interrupt the in-app notification.
            Log::warning('Web push failure could not be recorded.', [
                'endpoint_hash' => $subscription->endpoint_hash,
                'exception' => $recordingException::class,
            ]);
        }
    }

    private function makeWebPush(): ?WebPush
    {
        $client = $this->httpClient ?? new Client([
            'timeout' => max(1, (int) config('services.webpush.timeout_seconds', 5)),
            'connect_timeout' => max(1, (int) config('services.webpush.connect_timeout_seconds', 3)),
            'http_errors' => false,
            // Push services answer directly; refusing redirects keeps a stored
            // endpoint from steering the server at another host.
            'allow_redirects' => false,
        ]);

        try {
            return new WebPush(
                [
                    'VAPID' => [
                        'subject' => $this->setting('subject'),
                        'publicKey' => $this->setting('public_key'),
                        'privateKey' => $this->setting('private_key'),
                    ],
                ],
                [
                    'TTL' => self::TTL_SECONDS,
                    'urgency' => 'normal',
                ],
                $client,
                null,
                null,
                null,
                Log::getLogger(),
            );
        } catch (Throwable $exception) {
            // Invalid VAPID configuration must never break the notification
            // pipeline or expose key material in logs.
            Log::warning('Web push is unavailable.', [
                'exception' => $exception::class,
            ]);

            return null;
        }
    }

    private function setting(string $key): string
    {
        $value = config('services.webpush.'.$key);

        return is_string($value) ? trim($value) : '';
    }
}
