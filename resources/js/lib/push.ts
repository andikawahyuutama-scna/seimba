export type PushSubscriptionSummary = {
    id: number;
    endpoint: string;
    userAgent: string | null;
    createdAt: string | null;
    lastUsedAt: string | null;
};

export type PushStatusResponse = {
    enabled: boolean;
    vapidPublicKey: string | null;
    subscriptions: PushSubscriptionSummary[];
};

export class PushApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly errors?: Record<string, string[]>,
    ) {
        super(message);
        this.name = 'PushApiError';
    }
}

function csrfToken(): string {
    const meta = document.querySelector<HTMLMetaElement>(
        'meta[name="csrf-token"]',
    );

    if (meta?.content) {
        return meta.content;
    }

    const cookie = document.cookie
        .split('; ')
        .find((row) => row.startsWith('XSRF-TOKEN='));

    return cookie
        ? decodeURIComponent(cookie.split('=').slice(1).join('='))
        : '';
}

async function request<T>(
    method: 'GET' | 'POST' | 'DELETE',
    url: string,
    body?: unknown,
): Promise<T> {
    const options: RequestInit = {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': csrfToken(),
        },
    };

    if (body !== undefined) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    let payload: unknown = null;

    try {
        payload = await response.json();
    } catch {
        payload = null;
    }

    if (!response.ok) {
        const data = payload as {
            message?: string;
            errors?: Record<string, string[]>;
        } | null;
        const firstValidationError = data?.errors
            ? Object.values(data.errors).flat()[0]
            : undefined;

        throw new PushApiError(
            firstValidationError ??
                data?.message ??
                'Pengaturan notifikasi push belum dapat disimpan.',
            response.status,
            data?.errors,
        );
    }

    return payload as T;
}

export function isPushSupported(): boolean {
    return (
        typeof window !== 'undefined' &&
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window
    );
}

export function registerServiceWorker(): void {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
        return;
    }

    const register = () => {
        void navigator.serviceWorker.register('/sw.js').catch(() => {
            // Push remains optional; a failed registration must not break the
            // rest of the application.
        });
    };

    if (document.readyState === 'complete') {
        register();
    } else {
        window.addEventListener('load', register, { once: true });
    }
}

export function fetchPushStatus(): Promise<PushStatusResponse> {
    return request<PushStatusResponse>('GET', '/push/subscriptions');
}

export async function getBrowserSubscription(): Promise<PushSubscription | null> {
    if (!isPushSupported()) {
        return null;
    }

    const registration = await navigator.serviceWorker.getRegistration();

    if (!registration) {
        return null;
    }

    return registration.pushManager.getSubscription();
}

export async function enablePush(
    vapidPublicKey: string,
): Promise<PushSubscriptionSummary> {
    if (!isPushSupported()) {
        throw new PushApiError(
            'Browser ini tidak mendukung notifikasi push.',
            0,
        );
    }

    if (Notification.permission === 'denied') {
        throw new PushApiError(
            'Izin notifikasi diblokir. Ubah pengaturan situs di browser.',
            0,
        );
    }

    if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();

        if (permission !== 'granted') {
            throw new PushApiError('Izin notifikasi tidak diberikan.', 0);
        }
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
        subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToArrayBuffer(vapidPublicKey),
        });
    }

    const json = subscription.toJSON();
    const keys = json.keys ?? {};

    if (!json.endpoint || !keys.p256dh || !keys.auth) {
        throw new PushApiError('Langganan push browser tidak lengkap.', 0);
    }

    const response = await request<{
        subscription: PushSubscriptionSummary;
    }>('POST', '/push/subscriptions', {
        endpoint: json.endpoint,
        keys: {
            p256dh: keys.p256dh,
            auth: keys.auth,
        },
        contentEncoding: 'aes128gcm',
    });

    return response.subscription;
}

export async function disablePush(): Promise<boolean> {
    const subscription = await getBrowserSubscription();

    if (!subscription) {
        return false;
    }

    await request<{ removed: boolean }>('DELETE', '/push/subscriptions', {
        endpoint: subscription.endpoint,
    });

    await subscription.unsubscribe();

    return true;
}

function urlBase64ToArrayBuffer(base64String: string): ArrayBuffer {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, '+')
        .replace(/_/g, '/');
    const raw = window.atob(base64);
    const buffer = new ArrayBuffer(raw.length);
    const output = new Uint8Array(buffer);

    for (let index = 0; index < raw.length; index += 1) {
        output[index] = raw.charCodeAt(index);
    }

    return buffer;
}
