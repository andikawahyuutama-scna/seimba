/* SEIMBA service worker: static assets and Web Push only. */
const CACHE_NAME = 'seimba-static-v1';
const STATIC_PREFIXES = ['/build/', '/icons/'];
const STATIC_FILES = new Set([
    '/favicon.svg',
    '/favicon.ico',
    '/apple-touch-icon.png',
    '/manifest.webmanifest',
]);
const DEFAULT_URL = '/notifications';

function safeInternalUrl(value) {
    if (typeof value !== 'string' || value === '') {
        return DEFAULT_URL;
    }

    try {
        const url = new URL(value, self.location.origin);

        if (url.origin !== self.location.origin) {
            return DEFAULT_URL;
        }

        if (!url.pathname.startsWith('/') || url.pathname.startsWith('//')) {
            return DEFAULT_URL;
        }

        return url.pathname + url.search + url.hash;
    } catch {
        return DEFAULT_URL;
    }
}

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key !== CACHE_NAME)
                        .map((key) => caches.delete(key)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    // Only public build assets and icons are cacheable. Authenticated HTML,
    // Inertia responses, JSON endpoints, and private pages always go to the
    // network and are never written to a cache.
    const isStatic =
        STATIC_PREFIXES.some((prefix) => url.pathname.startsWith(prefix)) ||
        STATIC_FILES.has(url.pathname);

    if (!isStatic) {
        return;
    }

    event.respondWith(
        caches.open(CACHE_NAME).then(async (cache) => {
            const cached = await cache.match(request);

            if (cached) {
                return cached;
            }

            const response = await fetch(request);

            if (response.ok && response.type === 'basic') {
                cache.put(request, response.clone());
            }

            return response;
        }),
    );
});

self.addEventListener('push', (event) => {
    let payload = {};

    if (event.data) {
        try {
            payload = event.data.json();
        } catch {
            payload = {};
        }
    }

    const title =
        typeof payload.title === 'string' && payload.title !== ''
            ? payload.title
            : 'SEIMBA';
    const body =
        typeof payload.body === 'string' && payload.body !== ''
            ? payload.body
            : 'Ada pengingat baru di SEIMBA. Buka aplikasi untuk melihat detail.';
    const url = safeInternalUrl(payload.url);
    const tag =
        typeof payload.tag === 'string' && payload.tag !== ''
            ? payload.tag
            : 'seimba-reminder';

    event.waitUntil(
        self.registration.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            tag,
            data: { url },
        }),
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    const url = safeInternalUrl(event.notification.data?.url);

    event.waitUntil(
        (async () => {
            const clients = await self.clients.matchAll({
                type: 'window',
                includeUncontrolled: true,
            });

            for (const client of clients) {
                if ('focus' in client) {
                    await client.focus();

                    if ('navigate' in client) {
                        await client.navigate(url);
                    }

                    return;
                }
            }

            if (self.clients.openWindow) {
                await self.clients.openWindow(url);
            }
        })(),
    );
});
