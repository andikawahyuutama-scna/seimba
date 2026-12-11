<?php

use App\Http\Controllers\DailyCheckInController;
use App\Http\Controllers\DashboardController;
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

Route::middleware(['auth', 'verified'])->group(function () {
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

    Route::post('/tasks', [TaskController::class, 'store'])
        ->name('tasks.store');

    Route::patch('/tasks/{task}', [TaskController::class, 'update'])
        ->name('tasks.update');

    Route::delete('/tasks/{task}', [TaskController::class, 'destroy'])
        ->name('tasks.destroy');

    Route::patch('/tasks/{task}/toggle', [TaskController::class, 'toggle'])
        ->name('tasks.toggle');

    Route::inertia('digital-detox', 'digital-detox')
        ->name('digital-detox');

    Route::inertia('seimba-garden', 'seimba-garden')
        ->name('seimba-garden');

    Route::inertia('personal-insight', 'personal-insight')
        ->name('personal-insight');

    Route::inertia('profile', 'profile')
        ->name('profile.demo');
});

require __DIR__.'/settings.php';
