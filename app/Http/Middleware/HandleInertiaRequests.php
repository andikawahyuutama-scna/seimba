<?php

namespace App\Http\Middleware;

use App\Services\NotificationService;
use App\Services\ProfilePhotoService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user
                    ? [
                        ...$user->toArray(),
                        'avatar' => app(ProfilePhotoService::class)->urlFor($user),
                    ]
                    : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state')
                || $request->cookie('sidebar_state') === 'true',
            'notificationCenter' => function () use ($user): array {
                if ($user === null) {
                    return ['unreadCount' => 0, 'items' => []];
                }

                return app(NotificationService::class)->summaryFor($user);
            },
        ];
    }
}
