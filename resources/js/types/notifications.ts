export type NotificationItem = {
    id: string;
    category: string;
    categoryLabel: string;
    title: string;
    message: string;
    actionUrl: string | null;
    icon: string;
    isRead: boolean;
    readAt: string | null;
    createdAt: string | null;
    createdAtLabel: string | null;
};

export type NotificationCenterShared = {
    unreadCount: number;
    items: NotificationItem[];
};

export type NotificationCenterPageProps = {
    notifications: NotificationItem[];
    unreadCount: number;
    categoryCounts: Record<string, number>;
    total: number;
    currentPage: number;
    lastPage: number;
    activeCategory: string | null;
    categories: { value: string; label: string }[];
};

export type GlobalNotificationToast = {
    type?: 'success' | 'info' | 'warning' | 'error';
    message?: string;
};

export type GlobalTaskNoticeItem = {
    id: number | string;
    title: string;
    category?: string | null;
    duration?: string;
    done?: boolean;
};

export type PrivacyConsent = {
    category: string;
    label: string;
    description: string;
    allowed: boolean;
    consentedAt: string | null;
    revokedAt: string | null;
    version: string | null;
};

export type PrivacyCategory = {
    key: string;
    label: string;
    description: string;
};

export type PrivacyPageProps = {
    consents: PrivacyConsent[];
    categories: PrivacyCategory[];
    aiConversationCount: number;
};
