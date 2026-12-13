import { Link } from '@inertiajs/react';
import {
    Bell,
    CheckCheck,
    Leaf,
    ListTodo,
    Loader2,
    Smile,
    Smartphone,
    Sparkles,
    type LucideIcon,
} from 'lucide-react';
import NotificationDeleteDialog from './notification-delete-dialog';
import type { NotificationItem } from '@/types';

const icons: Record<string, LucideIcon> = {
    'list-todo': ListTodo,
    smile: Smile,
    smartphone: Smartphone,
    leaf: Leaf,
    sparkles: Sparkles,
    bell: Bell,
};

type NotificationItemCardProps = {
    notification: NotificationItem;
    busyId: string | null;
    onMarkRead: (notification: NotificationItem) => void;
    onRemove: (notification: NotificationItem) => void;
};

export default function NotificationItemCard({
    notification,
    busyId,
    onMarkRead,
    onRemove,
}: NotificationItemCardProps) {
    const Icon = icons[notification.icon] ?? Bell;
    const isBusy = busyId !== null;
    const isCurrentBusy = busyId === notification.id;

    return (
        <li
            className={`notifications-page__item${notification.isRead ? '' : ' is-unread'}`}
        >
            <span className="notifications-page__icon">
                <Icon aria-hidden="true" />
            </span>
            <div className="notifications-page__body">
                <div className="notifications-page__meta">
                    <span>{notification.categoryLabel}</span>
                    <time>{notification.createdAtLabel ?? 'Baru saja'}</time>
                </div>
                <strong>
                    {notification.title}
                    {!notification.isRead && (
                        <span
                            className="notifications-page__dot"
                            aria-label="Belum dibaca"
                        />
                    )}
                </strong>
                <p>{notification.message}</p>
                <div className="notifications-page__actions">
                    {notification.actionUrl && (
                        <Link href={notification.actionUrl} preserveScroll>
                            Buka
                        </Link>
                    )}
                    {!notification.isRead && (
                        <button
                            type="button"
                            onClick={() => onMarkRead(notification)}
                            disabled={isBusy}
                        >
                            {isCurrentBusy ? (
                                <Loader2
                                    aria-hidden="true"
                                    className="notifications-page__spin"
                                />
                            ) : (
                                <CheckCheck aria-hidden="true" />
                            )}
                            Tandai dibaca
                        </button>
                    )}
                    <NotificationDeleteDialog
                        notification={notification}
                        disabled={isBusy}
                        onConfirm={onRemove}
                    />
                </div>
            </div>
        </li>
    );
}
