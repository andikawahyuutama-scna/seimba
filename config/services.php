<?php

$aiProvider = env('AI_PROVIDER', 'openai');
$aiProvider = is_string($aiProvider) && trim($aiProvider) !== ''
    ? strtolower(trim($aiProvider))
    : 'openai';
$aiBaseUrl = env('AI_BASE_URL');

if (! is_string($aiBaseUrl) || trim($aiBaseUrl) === '') {
    $aiBaseUrl = $aiProvider === 'gemini'
        ? 'https://generativelanguage.googleapis.com/v1beta/openai'
        : 'https://api.openai.com/v1';
}

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'ai' => [
        'provider' => $aiProvider,
        'api_key' => env('AI_API_KEY'),
        'base_url' => $aiBaseUrl,
        'model' => env('AI_MODEL', 'gpt-4o-mini'),
        'timeout_seconds' => (int) env('AI_TIMEOUT_SECONDS', 12),
        'retries' => (int) env('AI_RETRIES', 2),
        'max_message_length' => (int) env('AI_MAX_MESSAGE_LENGTH', 1200),
        'max_context_length' => (int) env('AI_MAX_CONTEXT_LENGTH', 4000),
        'rate_limit_per_minute' => (int) env('AI_RATE_LIMIT_PER_MINUTE', 20),
        'consent_version' => env('AI_CONSENT_VERSION', '2026-12'),
    ],

    'webpush' => [
        // Browser push is optional. When either key is missing the app keeps
        // working and the push settings card reports that it is unavailable.
        'public_key' => env('VAPID_PUBLIC_KEY'),
        'private_key' => env('VAPID_PRIVATE_KEY'),
        'subject' => env('VAPID_SUBJECT', env('APP_URL', 'http://localhost')),
        'timeout_seconds' => (int) env('VAPID_TIMEOUT_SECONDS', 5),
        'connect_timeout_seconds' => (int) env('VAPID_CONNECT_TIMEOUT_SECONDS', 3),
        'max_failures' => (int) env('VAPID_MAX_FAILURES', 5),
    ],

];
