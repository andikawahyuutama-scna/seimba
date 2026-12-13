export type AiMessageRole = 'user' | 'assistant';

export type AiMessage = {
    id: number;
    role: AiMessageRole;
    content: string;
    fallback: boolean;
    createdAt: string | null;
};

export type AiConversationSummary = {
    id: number;
    title: string;
    messageCount: number;
    lastMessage: string | null;
    lastMessageAt: string | null;
    createdAt: string | null;
};

export type AiConversation = {
    id: number;
    title: string;
    messageCount: number;
    lastMessageAt: string | null;
    messages: AiMessage[];
};

export type AiConsent = {
    category: string;
    label: string;
    allowed: boolean;
    consentedAt: string | null;
    revokedAt: string | null;
};

export type AiLimits = {
    maxMessageLength: number;
};

export type AiBootstrapResponse = {
    conversations: AiConversationSummary[];
    consents: AiConsent[];
    limits: AiLimits;
};

export type AiConversationResponse = {
    conversation: AiConversation;
    limits: AiLimits;
};

export type AiSendResponse = {
    conversation: AiConversationSummary;
    userMessage: AiMessage;
    assistantMessage: AiMessage;
    fallback: boolean;
};

export type AiConsentResponse = {
    consent: {
        category: string;
        allowed: boolean;
        consentedAt: string | null;
        revokedAt: string | null;
    };
    consents: AiConsent[];
};

export class AiApiError extends Error {
    status: number;
    errors?: Record<string, string[]>;

    constructor(
        message: string,
        status: number,
        errors?: Record<string, string[]>,
    ) {
        super(message);
        this.name = 'AiApiError';
        this.status = status;
        this.errors = errors;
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

function fallbackMessage(status: number): string {
    if (status === 401) {
        return 'Sesi kamu sudah berakhir. Muat ulang halaman lalu coba lagi.';
    }

    if (status === 419) {
        return 'Sesi kedaluwarsa. Muat ulang halaman lalu coba lagi.';
    }

    if (status === 429) {
        return 'Terlalu banyak permintaan ke AI. Tunggu sebentar lalu coba lagi.';
    }

    if (status === 503) {
        return 'Layanan AI sedang tidak tersedia. Coba lagi beberapa saat lagi.';
    }

    return 'Terjadi kesalahan. Silakan coba lagi.';
}

async function request<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    body?: unknown,
): Promise<T> {
    const init: RequestInit = {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': csrfToken(),
        },
    };

    if (method !== 'GET' && body !== undefined) {
        init.body = JSON.stringify(body);
    }

    const response = await fetch(url, init);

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

        throw new AiApiError(
            firstValidationError ??
                data?.message ??
                fallbackMessage(response.status),
            response.status,
            data?.errors,
        );
    }

    return payload as T;
}

export const aiApi = {
    list: () => request<AiBootstrapResponse>('GET', '/ai/conversations'),

    create: (title?: string) =>
        request<{ conversation: AiConversationSummary }>(
            'POST',
            '/ai/conversations',
            title ? { title } : {},
        ),

    show: (conversationId: number) =>
        request<AiConversationResponse>(
            'GET',
            `/ai/conversations/${conversationId}`,
        ),

    send: (conversationId: number, message: string) =>
        request<AiSendResponse>(
            'POST',
            `/ai/conversations/${conversationId}/messages`,
            { message },
        ),

    remove: (conversationId: number) =>
        request<{ deleted: boolean }>(
            'DELETE',
            `/ai/conversations/${conversationId}`,
        ),

    updateConsent: (category: string, isAllowed: boolean) =>
        request<AiConsentResponse>(
            'PATCH',
            `/privacy/consents/${encodeURIComponent(category)}`,
            { is_allowed: isAllowed },
        ),
};
