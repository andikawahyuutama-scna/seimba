<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted Proxies
    |--------------------------------------------------------------------------
    |
    | Render terminates TLS at its edge proxy and forwards requests from an
    | internal address. When the application runs behind that proxy, set
    | TRUSTED_PROXIES to the proxy address (or "*" when the container is only
    | reachable through the platform proxy) so Laravel can read the
    | X-Forwarded-* headers. This keeps generated URLs on HTTPS, marks session
    | cookies secure, and rate limits by the real client IP.
    |
    | A comma-separated list is supported. Leave it empty for local
    | development, where requests do not pass through a proxy.
    |
    */

    'proxies' => env('TRUSTED_PROXIES') ?: null,

];
