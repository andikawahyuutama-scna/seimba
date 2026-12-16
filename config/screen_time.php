<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Web Screen Time Activity
    |--------------------------------------------------------------------------
    |
    | The browser sends small, idempotent activity chunks. Durations are stored
    | in seconds and never extracted from the manual device Screen Time tables.
    |
    */

    'max_chunk_seconds' => (int) env('SCREEN_TIME_MAX_CHUNK_SECONDS', 300),
    'max_clock_skew_seconds' => (int) env('SCREEN_TIME_MAX_CLOCK_SKEW_SECONDS', 300),
    'max_queue_age_days' => (int) env('SCREEN_TIME_MAX_QUEUE_AGE_DAYS', 30),
    'clock_tolerance_seconds' => (int) env('SCREEN_TIME_CLOCK_TOLERANCE_SECONDS', 60),
];
