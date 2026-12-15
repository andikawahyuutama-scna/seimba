import { Link, usePage } from '@inertiajs/react';
import {
    Bell,
    Clock3,
    Leaf,
    ListTodo,
    Smile,
    Smartphone,
    Sparkles,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { NotificationCenterShared, NotificationItem } from '@/types';
import '../../css/seimba-notification-menu.css';

type ExtendedNotificationItem = NotificationItem & {
    isOverdue?: boolean;
};

const icons: Record<string, LucideIcon> = {
    'list-todo': ListTodo,
    smile: Smile,
    smartphone: Smartphone,
    leaf: Leaf,
    sparkles: Sparkles,
    bell: Bell,
};

function ItemIcon({ item }: { item: ExtendedNotificationItem }) {
    const Icon = icons[item.icon] ?? Bell;

    return <Icon aria-hidden="true" />;
}

function isOverdueNotification(item: ExtendedNotificationItem): boolean {
    if (item.isOverdue) {
        return true;
    }

    const titleLower = item.title.toLowerCase();
    const messageLower = item.message.toLowerCase();

    return (
        titleLower.includes('jadwal lewat') ||
        titleLower.includes('waktu terlewat') ||
        messageLower.includes('sudah lewat')
    );
}

function resolveTaskPlannerHref(item: ExtendedNotificationItem): string {
    if (isOverdueNotification(item) || item.category === 'tasks') {
        return '/task-planner';
    }

    if (!item.actionUrl || item.actionUrl === '/dashboard') {
        return '/task-planner';
    }

    return item.actionUrl;
}

export default function SeimbaNotificationMenu() {
    const { notificationCenter } = usePage().props as {
        notificationCenter: NotificationCenterShared;
    };
    const items = (notificationCenter.items ??
        []) as ExtendedNotificationItem[];
    const { unreadCount } = notificationCenter;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    className="seimba-notification-menu__trigger"
                    type="button"
                    aria-label={`Buka riwayat notifikasi${unreadCount > 0 ? `, ${unreadCount} belum dibaca` : ''}`}
                    title="Riwayat notifikasi"
                >
                    <Bell aria-hidden="true" />
                    {unreadCount > 0 && (
                        <span
                            className="seimba-notification-menu__badge"
                            aria-hidden="true"
                        />
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="seimba-notification-menu"
                align="end"
                sideOffset={8}
            >
                <DropdownMenuLabel className="seimba-notification-menu__title">
                    Riwayat Notifikasi
                    {unreadCount > 0 && (
                        <span className="seimba-notification-menu__count">
                            {unreadCount} baru
                        </span>
                    )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {items.length === 0 ? (
                    <p className="seimba-notification-menu__empty">
                        Belum ada notifikasi. Pengingat dan update penting akan
                        muncul di sini.
                    </p>
                ) : (
                    items.map((item, index) => {
                        const overdue = isOverdueNotification(item);
                        const href = resolveTaskPlannerHref(item);
                        const isLast = index === items.length - 1;

                        return (
                            <DropdownMenuItem
                                asChild
                                className={`seimba-notification-menu__item${overdue ? ' is-overdue' : ''}`}
                                key={item.id}
                                style={{
                                    marginBottom: isLast ? 0 : '8px',
                                    borderRadius: '12px',
                                    ...(overdue
                                        ? {
                                              backgroundColor: '#fef2f2',
                                              borderLeft: '3px solid #dc2626',
                                          }
                                        : {}),
                                }}
                            >
                                <Link
                                    href={href}
                                    aria-label={item.title}
                                    style={
                                        overdue
                                            ? { color: '#991b1b' }
                                            : undefined
                                    }
                                >
                                    <span
                                        className="seimba-notification-menu__icon"
                                        style={
                                            overdue
                                                ? {
                                                      backgroundColor:
                                                          '#fee2e2',
                                                      color: '#dc2626',
                                                  }
                                                : undefined
                                        }
                                    >
                                        <ItemIcon item={item} />
                                    </span>
                                    <span className="seimba-notification-menu__copy">
                                        <strong
                                            style={
                                                overdue
                                                    ? { color: '#b91c1c' }
                                                    : undefined
                                            }
                                        >
                                            {item.title}
                                            {!item.isRead && (
                                                <span
                                                    className="seimba-notification-menu__dot"
                                                    style={
                                                        overdue
                                                            ? {
                                                                  backgroundColor:
                                                                      '#dc2626',
                                                              }
                                                            : undefined
                                                    }
                                                />
                                            )}
                                        </strong>
                                        <span
                                            style={
                                                overdue
                                                    ? { color: '#7f1d1d' }
                                                    : undefined
                                            }
                                        >
                                            {item.message}
                                        </span>
                                        <small
                                            style={
                                                overdue
                                                    ? { color: '#b91c1c' }
                                                    : undefined
                                            }
                                        >
                                            <Clock3 aria-hidden="true" />
                                            {item.createdAtLabel ?? 'Baru saja'}
                                        </small>
                                    </span>
                                </Link>
                            </DropdownMenuItem>
                        );
                    })
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    asChild
                    className="seimba-notification-menu__view-all"
                >
                    <Link href="/notifications">Lihat semua notifikasi</Link>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
