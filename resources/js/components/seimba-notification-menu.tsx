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

const icons: Record<string, LucideIcon> = {
    'list-todo': ListTodo,
    smile: Smile,
    smartphone: Smartphone,
    leaf: Leaf,
    sparkles: Sparkles,
    bell: Bell,
};

function ItemIcon({ item }: { item: NotificationItem }) {
    const Icon = icons[item.icon] ?? Bell;

    return <Icon aria-hidden="true" />;
}

export default function SeimbaNotificationMenu() {
    const { notificationCenter } = usePage().props as {
        notificationCenter: NotificationCenterShared;
    };
    const { items, unreadCount } = notificationCenter;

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
                    items.map((item) => (
                        <DropdownMenuItem
                            asChild
                            className="seimba-notification-menu__item"
                            key={item.id}
                        >
                            <Link
                                href={item.actionUrl ?? '/notifications'}
                                aria-label={item.title}
                            >
                                <span className="seimba-notification-menu__icon">
                                    <ItemIcon item={item} />
                                </span>
                                <span className="seimba-notification-menu__copy">
                                    <strong>
                                        {item.title}
                                        {!item.isRead && (
                                            <span className="seimba-notification-menu__dot" />
                                        )}
                                    </strong>
                                    <span>{item.message}</span>
                                    <small>
                                        <Clock3 aria-hidden="true" />
                                        {item.createdAtLabel ?? 'Baru saja'}
                                    </small>
                                </span>
                            </Link>
                        </DropdownMenuItem>
                    ))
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
