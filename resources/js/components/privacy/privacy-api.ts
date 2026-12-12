import type { PrivacyConsent } from '@/types';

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

export class PrivacyApiError extends Error {
    constructor(
        message: string,
        public readonly status: number,
        public readonly errors?: Record<string, string[]>,
    ) {
        super(message);
        this.name = 'PrivacyApiError';
    }
}

async function request<T>(
    method: 'PATCH',
    url: string,
    body?: unknown,
): Promise<T> {
    const response = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': csrfToken(),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });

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

        throw new PrivacyApiError(
            firstValidationError ??
                data?.message ??
                'Perubahan privasi belum dapat disimpan.',
            response.status,
            data?.errors,
        );
    }

    return payload as T;
}

export const privacyApi = {
    updateConsent: (category: string, isAllowed: boolean) =>
        request<{ consents: PrivacyConsent[] }>(
            'PATCH',
            `/privacy/consents/${encodeURIComponent(category)}`,
            { is_allowed: isAllowed },
        ),
};
