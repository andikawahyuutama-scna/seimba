<?php

namespace App\Providers;

use App\Models\User;
use App\Notifications\Channels\WebPushChannel;
use App\Policies\NotificationPolicy;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Logout;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
        $this->configureDefaults();
        $this->configurePushSubscriptions();

        Notification::extend(
            'webpush',
            fn (): WebPushChannel => app(WebPushChannel::class),
        );

        Gate::policy(DatabaseNotification::class, NotificationPolicy::class);
    }

    /**
     * Push subscriptions identify one browser. Removing them on logout keeps a
     * second account on the same device from receiving the previous user's
     * lock-screen reminders. The browser can subscribe again with one click.
     */
    protected function configurePushSubscriptions(): void
    {
        Event::listen(Logout::class, function (Logout $event): void {
            if (! $event->user instanceof User || ! Schema::hasTable('push_subscriptions')) {
                return;
            }

            $event->user->pushSubscriptions()->delete();
        });
    }

    protected function configureRateLimiting(): void
    {
        RateLimiter::for('ai', function (Request $request): Limit {
            $identifier = $request->user()?->getAuthIdentifier() ?? $request->ip();

            return Limit::perMinute(
                max(1, (int) config('services.ai.rate_limit_per_minute', 20)),
            )->by('ai:'.$identifier);
        });

        RateLimiter::for('privacy', function (Request $request): Limit {
            $identifier = $request->user()?->getAuthIdentifier() ?? $request->ip();

            return Limit::perMinute(10)->by('privacy:'.$identifier);
        });

        RateLimiter::for('notifications', function (Request $request): Limit {
            $identifier = $request->user()?->getAuthIdentifier() ?? $request->ip();

            return Limit::perMinute(60)->by('notifications:'.$identifier);
        });

        RateLimiter::for('preferences', function (Request $request): Limit {
            $identifier = $request->user()?->getAuthIdentifier() ?? $request->ip();

            return Limit::perMinute(30)->by('preferences:'.$identifier);
        });

        RateLimiter::for('push', function (Request $request): Limit {
            $identifier = $request->user()?->getAuthIdentifier() ?? $request->ip();

            return Limit::perMinute(30)->by('push:'.$identifier);
        });

        RateLimiter::for('screen-time-activity', function (Request $request): Limit {
            $identifier = $request->user()?->getAuthIdentifier() ?? $request->ip();

            return Limit::perMinute(120)->by('screen-time-activity:'.$identifier);
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
