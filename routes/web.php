<?php

use App\Http\Controllers\AiAssistantController;
use App\Http\Controllers\ChallengeController;
use App\Http\Controllers\DailyCheckInController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GardenController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PersonalInsightController;
use App\Http\Controllers\PreferenceController;
use App\Http\Controllers\PrivacyController;
use App\Http\Controllers\ProfilePageController;
use App\Http\Controllers\ProfilePhotoController;
use App\Http\Controllers\PushSubscriptionController;
use App\Http\Controllers\ScreenTimeController;
use App\Http\Controllers\TaskController;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    try {
        $userCount = User::query()->count();
    } catch (QueryException $exception) {
        Log::warning('Unable to load landing page user count; showing demo statistic.', [
            'exception' => $exception::class,
            'message' => $exception->getMessage(),
        ]);

        $userCount = null;
    }

    return Inertia::render('welcome', [
        'userCount' => $userCount,
    ]);
})->name('home');

/*
|--------------------------------------------------------------------------
| Authenticated Application Routes
|--------------------------------------------------------------------------
*/
Route::get('/healtz', function () {
    return response()->json(['status' => 'ok']);
});

// Profile photos are public images. The path comes from the database and is
// streamed from the configured disk; no client-supplied filesystem path is used.
Route::get('/profile/photo/{user}', [ProfilePhotoController::class, 'show'])
    ->name('profile.photo');

Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])
        ->name('dashboard');

    Route::get('/mood-energy', [DailyCheckInController::class, 'index'])
        ->name('mood-energy');

    Route::post('/mood-energy', [DailyCheckInController::class, 'store'])
        ->name('mood-energy.store');

    Route::get('/mood-energy/history', [DailyCheckInController::class, 'history'])
        ->name('mood-energy.history');

    Route::get('/task-planner', [TaskController::class, 'index'])
        ->name('task-planner');

    Route::get('/screen-time', [ScreenTimeController::class, 'index'])
        ->name('screen-time');

    Route::post('/screen-time', [ScreenTimeController::class, 'store'])
        ->name('screen-time.store');

    Route::post('/screen-time/activity', [ScreenTimeController::class, 'activity'])
        ->middleware('throttle:screen-time-activity')
        ->name('screen-time.activity');

    Route::patch('/screen-time/{screenTime}', [ScreenTimeController::class, 'update'])
        ->name('screen-time.update');

    Route::delete('/screen-time/{screenTime}', [ScreenTimeController::class, 'destroy'])
        ->name('screen-time.destroy');

    Route::post('/tasks', [TaskController::class, 'store'])
        ->name('tasks.store');

    Route::patch('/tasks/{task}', [TaskController::class, 'update'])
        ->name('tasks.update');

    Route::delete('/tasks/{task}', [TaskController::class, 'destroy'])
        ->name('tasks.destroy');

    Route::patch('/tasks/{task}/toggle', [TaskController::class, 'toggle'])
        ->name('tasks.toggle');

    Route::get('/digital-detox', [ChallengeController::class, 'index'])
        ->name('digital-detox');

    Route::post('/digital-detox/challenges/{challenge}/start', [ChallengeController::class, 'start'])
        ->name('digital-detox.start');

    Route::patch('/digital-detox/challenges/{userChallenge}', [ChallengeController::class, 'update'])
        ->name('digital-detox.update');

    Route::post('/digital-detox/challenges/{userChallenge}/progress', [ChallengeController::class, 'progress'])
        ->name('digital-detox.progress');

    Route::post('/digital-detox/challenges/{userChallenge}/complete', [ChallengeController::class, 'complete'])
        ->name('digital-detox.complete');

    Route::get('/seimba-garden', [GardenController::class, 'index'])
        ->name('seimba-garden');

    Route::post('/seimba-garden/care', [GardenController::class, 'care'])
        ->name('seimba-garden.care');

    Route::post('/seimba-garden/items/{gardenItem}/purchase', [GardenController::class, 'purchase'])
        ->name('seimba-garden.purchase');

    Route::get('/ai/conversations', [AiAssistantController::class, 'index'])
        ->middleware('throttle:ai')
        ->name('ai.conversations.index');

    Route::post('/ai/conversations', [AiAssistantController::class, 'store'])
        ->middleware('throttle:ai')
        ->name('ai.conversations.store');

    Route::get('/ai/conversations/{conversation}', [AiAssistantController::class, 'show'])
        ->middleware('throttle:ai')
        ->name('ai.conversations.show');

    Route::post('/ai/conversations/{conversation}/messages', [AiAssistantController::class, 'message'])
        ->middleware('throttle:ai')
        ->name('ai.messages.store');

    Route::delete('/ai/conversations/{conversation}', [AiAssistantController::class, 'destroy'])
        ->middleware('throttle:ai')
        ->name('ai.conversations.destroy');

    Route::get('/privacy', [PrivacyController::class, 'show'])
        ->name('privacy.index');

    Route::get('/privacy/export', [PrivacyController::class, 'export'])
        ->middleware('throttle:privacy')
        ->name('privacy.export');

    Route::delete('/privacy/ai-conversations', [PrivacyController::class, 'destroyAiConversations'])
        ->middleware('throttle:privacy')
        ->name('privacy.ai-conversations.destroy');

    Route::get('/privacy/consents', [PrivacyController::class, 'index'])
        ->name('privacy.consents.index');

    Route::patch('/privacy/consents/{category}', [PrivacyController::class, 'update'])
        ->middleware('throttle:ai')
        ->name('privacy.consents.update');

    Route::get('/notifications', [NotificationController::class, 'index'])
        ->name('notifications.index');

    Route::get('/push/subscriptions', [PushSubscriptionController::class, 'index'])
        ->middleware('throttle:push')
        ->name('push.subscriptions.index');

    Route::post('/push/subscriptions', [PushSubscriptionController::class, 'store'])
        ->middleware('throttle:push')
        ->name('push.subscriptions.store');

    Route::delete('/push/subscriptions', [PushSubscriptionController::class, 'destroy'])
        ->middleware('throttle:push')
        ->name('push.subscriptions.destroy');

    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead'])
        ->middleware('throttle:notifications')
        ->name('notifications.read-all');

    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead'])
        ->middleware('throttle:notifications')
        ->name('notifications.read');

    Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy'])
        ->middleware('throttle:notifications')
        ->name('notifications.destroy');

    Route::patch('/preferences', [PreferenceController::class, 'update'])
        ->middleware('throttle:preferences')
        ->name('preferences.update');

    Route::get('/personal-insight', [PersonalInsightController::class, 'index'])
        ->name('personal-insight');

    Route::get('/personal-insight/weekly', [PersonalInsightController::class, 'weekly'])
        ->name('personal-insight.weekly');

    Route::get('/profile', ProfilePageController::class)
        ->name('profile.demo');

    Route::patch('/profile', [ProfilePageController::class, 'update'])
        ->name('profile.details.update');

    Route::post('/profile/photo', [ProfilePhotoController::class, 'store'])
        ->middleware('throttle:preferences')
        ->name('profile.photo.update');

    Route::delete('/profile/photo', [ProfilePhotoController::class, 'destroy'])
        ->middleware('throttle:preferences')
        ->name('profile.photo.destroy');
});

require __DIR__.'/settings.php';
