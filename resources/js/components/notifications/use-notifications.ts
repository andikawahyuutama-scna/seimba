import { router } from '@inertiajs/react';
import { useState } from 'react';
import type { NotificationItem } from '@/types';

export function useNotifications(unreadCount: number) {
    const [busyId, setBusyId] = useState<string | null>(null);
    const [markingAll, setMarkingAll] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const markAllRead = () => {
        if (unreadCount === 0 || markingAll) {
            return;
        }

        router.patch(
            '/notifications/read-all',
            {},
            {
                preserveScroll: true,
                onStart: () => {
                    setMarkingAll(true);
                    setError(null);
                },
                onFinish: () => setMarkingAll(false),
                onError: () =>
                    setError('Notifikasi belum dapat ditandai. Coba lagi.'),
            },
        );
    };

    const markRead = (notification: NotificationItem) => {
        if (notification.isRead || busyId !== null) {
            return;
        }

        router.patch(
            `/notifications/${notification.id}/read`,
            {},
            {
                preserveScroll: true,
                onStart: () => {
                    setBusyId(notification.id);
                    setError(null);
                },
                onFinish: () => setBusyId(null),
                onError: () =>
                    setError('Status notifikasi belum dapat diperbarui.'),
            },
        );
    };

    const remove = (notification: NotificationItem) => {
        if (busyId !== null) {
            return;
        }

        router.delete(`/notifications/${notification.id}`, {
            preserveScroll: true,
            onStart: () => {
                setBusyId(notification.id);
                setError(null);
            },
            onFinish: () => setBusyId(null),
            onError: () => setError('Notifikasi belum dapat dihapus.'),
        });
    };

    return {
        busyId,
        markingAll,
        error,
        markAllRead,
        markRead,
        remove,
    };
}
