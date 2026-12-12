<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| SEIMBA Smart Reminders
|--------------------------------------------------------------------------
|
| Local development: run `php artisan schedule:work` in a separate terminal.
| Production: add the standard `* * * * * php artisan schedule:run` cron entry
| or run a long-lived `php artisan schedule:work` service. Reminders only run
| when one of these is active.
|
*/
Schedule::command('seimba:send-reminders')
    ->everyFifteenMinutes()
    ->withoutOverlapping()
    ->onOneServer();
