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
    notification: NotificationItem & { isOverdue?: boolean };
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

    const isOverdue =
        Boolean(notification.isOverdue) ||
        notification.title.toLowerCase().includes('jadwal lewat:') ||
        notification.title.toLowerCase().includes('waktu terlewat:') ||
        notification.message.toLowerCase().includes('sudah lewat');

    const targetHref = notification.actionUrl || '/task-planner';

    return (
        <li
            className={`notifications-page__item${notification.isRead ? '' : ' is-unread'}${isOverdue ? ' is-overdue' : ''}`}
            style={
                isOverdue
                    ? {
                          backgroundColor: '#fef2f2',
                          borderColor: '#f87171',
                      }
                    : undefined
            }
        >
            <span
                className="notifications-page__icon"
                style={
                    isOverdue
                        ? {
                              backgroundColor: '#fee2e2',
                              color: '#dc2626',
                          }
                        : undefined
                }
            >
                <Icon aria-hidden="true" />
            </span>
            <div className="notifications-page__body">
                <div className="notifications-page__meta">
                    <span
                        style={
                            isOverdue
                                ? { color: '#b91c1c', fontWeight: 700 }
                                : undefined
                        }
                    >
                        {notification.categoryLabel}
                    </span>
                    <time style={isOverdue ? { color: '#b91c1c' } : undefined}>
                        {notification.createdAtLabel ?? 'Baru saja'}
                    </time>
                </div>
                <strong style={isOverdue ? { color: '#991b1b' } : undefined}>
                    {notification.title}
                    {!notification.isRead && (
                        <span
                            className="notifications-page__dot"
                            aria-label="Belum dibaca"
                            style={
                                isOverdue
                                    ? { backgroundColor: '#dc2626' }
                                    : undefined
                            }
                        />
                    )}
                </strong>
                <p
                    style={
                        isOverdue
                            ? { color: '#7f1d1d', fontWeight: 500 }
                            : undefined
                    }
                >
                    {notification.message}
                </p>
                <div className="notifications-page__actions">
                    <Link
                        href={targetHref}
                        preserveScroll
                        style={
                            isOverdue
                                ? { color: '#b91c1c', fontWeight: 700 }
                                : undefined
                        }
                    >
                        Buka
                    </Link>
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
