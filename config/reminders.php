<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Reminder evaluation limits
    |--------------------------------------------------------------------------
    |
    | Smart reminders should reduce notification pressure. Each evaluation run
    | selects at most `max_per_run` candidates, ranked by priority. The per-user
    | daily limit is stored in preferences and defaults to the value below.
    |
    */
    'max_per_run' => 1,

    'default_daily_limit' => 5,

    'quiet_hours' => [
        'enabled' => false,
        'start' => '22:00',
        'end' => '07:00',
    ],

    /*
    |--------------------------------------------------------------------------
    | Reminder priorities
    |--------------------------------------------------------------------------
    |
    | Higher scores win when several reminders are eligible in the same run.
    | Task priorities add the configured bonus on top of the reminder base.
    |
    */
    'priorities' => [
        'overdue_task' => 100,
        'upcoming_task' => 75,
        'check_in' => 50,
        'screen_time' => 45,
        'work_break' => 35,
        'digital_habit' => 25,
        'weekly_insight' => 20,
    ],

    'task_priority_bonus' => [
        'high' => 15,
        'medium' => 8,
        'low' => 3,
    ],
];
