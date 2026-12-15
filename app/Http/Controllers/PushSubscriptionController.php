<?php

namespace App\Http\Controllers;

use App\Http\Requests\DestroyPushSubscriptionRequest;
use App\Http\Requests\StorePushSubscriptionRequest;
use App\Models\PushSubscription;
use App\Services\WebPushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    public function __construct(private readonly WebPushService $webPush) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()
            ->json([
                'enabled' => $this->webPush->enabled(),
                'vapidPublicKey' => $this->webPush->publicKey(),
                'subscriptions' => $user->pushSubscriptions()
                    ->latest()
                    ->get()
                    ->map(fn (PushSubscription $subscription): array => $subscription->toClientArray())
                    ->values()
                    ->all(),
            ])
            ->header('Cache-Control', 'no-store, private');
    }

    public function store(StorePushSubscriptionRequest $request): JsonResponse
    {
        $subscription = $this->webPush->subscribe(
            $request->user(),
            [
                'endpoint' => (string) $request->validated('endpoint'),
                'keys' => [
                    'p256dh' => (string) $request->validated('keys.p256dh'),
                    'auth' => (string) $request->validated('keys.auth'),
                ],
                'contentEncoding' => (string) ($request->validated('contentEncoding') ?? 'aes128gcm'),
            ],
            $request->userAgent(),
        );

        return response()
            ->json([
                'subscription' => $subscription->toClientArray(),
            ], 201)
            ->header('Cache-Control', 'no-store, private');
    }

    public function destroy(DestroyPushSubscriptionRequest $request): JsonResponse
    {
        $removed = $this->webPush->unsubscribe(
            $request->user(),
            (string) $request->validated('endpoint'),
        );

        return response()
            ->json(['removed' => $removed])
            ->header('Cache-Control', 'no-store, private');
    }
}
