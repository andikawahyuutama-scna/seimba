<?php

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

Route::inertia('dashboard', 'dashboard')->name('dashboard');
Route::inertia('mood-energy', 'mood-energy')->name('mood-energy');
Route::inertia('mood-energy/history', 'mood-energy-history')->name('mood-energy.history');
Route::inertia('task-planner', 'task-planner')->name('task-planner');
Route::inertia('digital-detox', 'digital-detox')->name('digital-detox');
Route::inertia('seimba-garden', 'seimba-garden')->name('seimba-garden');
Route::inertia('personal-insight', 'personal-insight')->name('personal-insight');
Route::inertia('profile', 'profile')->name('profile.demo');

require __DIR__.'/settings.php';
