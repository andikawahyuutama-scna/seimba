import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Bell,
    CheckCheck,
    Leaf,
    ListTodo,
    Loader2,
    Smile,
    Smartphone,
    Sparkles,
    Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import '../../css/dashboard.css';
import '../../css/notifications.css';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import type { NotificationCenterPageProps, NotificationItem } from '@/types';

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

export default function NotificationsPage() {
    const page = usePage();
    const {
        notifications,
        unreadCount,
        categoryCounts,
        activeCategory,
        categories,
    } = page.props as unknown as NotificationCenterPageProps;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [markingAll, setMarkingAll] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const allTotal = Object.values(categoryCounts).reduce(
        (total, count) => total + count,
        0,
    );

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

    return (
        <>
            <Head title="Pusat Notifikasi" />
            <div className="seimba-dashboard notifications-page">
                <SeimbaSidebar
                    activePage="notifications"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header notifications-page__header">
                        <div>
                            <span>PUSAT NOTIFIKASI</span>
                            <h1>Notifikasi</h1>
                            <p>
                                Pengingat tugas, check-in, dan kebiasaan
                                digitalmu terangkum di satu tempat.
                            </p>
                        </div>
                        <div className="seimba-dashboard__header-actions">
                            <button
                                className="notifications-page__mark-all"
                                type="button"
                                onClick={markAllRead}
                                disabled={unreadCount === 0 || markingAll}
                            >
                                {markingAll ? (
                                    <Loader2
                                        aria-hidden="true"
                                        className="notifications-page__spin"
                                    />
                                ) : (
                                    <CheckCheck aria-hidden="true" />
                                )}
                                Tandai semua dibaca
                            </button>
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="notifications-page__content">
                        <div className="notifications-page__summary">
                            <div>
                                <strong>{unreadCount}</strong>
                                <span>belum dibaca</span>
                            </div>
                            <div>
                                <strong>{allTotal}</strong>
                                <span>total notifikasi</span>
                            </div>
                        </div>

                        {error && (
                            <p
                                className="notifications-page__error"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        <nav
                            className="notifications-page__tabs"
                            aria-label="Filter kategori notifikasi"
                        >
                            <Link
                                href="/notifications"
                                className={
                                    activeCategory === null
                                        ? 'is-active'
                                        : undefined
                                }
                                preserveScroll
                            >
                                Semua
                                <span>{allTotal}</span>
                            </Link>
                            {categories.map((category) => (
                                <Link
                                    href={`/notifications?category=${category.value}`}
                                    className={
                                        activeCategory === category.value
                                            ? 'is-active'
                                            : undefined
                                    }
                                    preserveScroll
                                    key={category.value}
                                >
                                    {category.label}
                                    <span>
                                        {categoryCounts[category.value] ?? 0}
                                    </span>
                                </Link>
                            ))}
                        </nav>

                        {notifications.length === 0 ? (
                            <section className="notifications-page__empty">
                                <span>
                                    <Bell aria-hidden="true" />
                                </span>
                                <h2>Belum ada notifikasi</h2>
                                <p>
                                    Saat pengingat pintar aktif, notifikasi
                                    tugas dan kebiasaan akan muncul di sini.
                                </p>
                                <Link
                                    className="notifications-page__empty-link"
                                    href="/profile"
                                >
                                    Atur preferensi pengingat
                                </Link>
                            </section>
                        ) : (
                            <ul className="notifications-page__list">
                                {notifications.map((notification) => (
                                    <li
                                        className={`notifications-page__item${notification.isRead ? '' : ' is-unread'}`}
                                        key={notification.id}
                                    >
                                        <span className="notifications-page__icon">
                                            <ItemIcon item={notification} />
                                        </span>
                                        <div className="notifications-page__body">
                                            <div className="notifications-page__meta">
                                                <span>
                                                    {notification.categoryLabel}
                                                </span>
                                                <time>
                                                    {notification.createdAtLabel ??
                                                        'Baru saja'}
                                                </time>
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
                                                    <Link
                                                        href={
                                                            notification.actionUrl
                                                        }
                                                        preserveScroll
                                                    >
                                                        Buka
                                                    </Link>
                                                )}
                                                {!notification.isRead && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            markRead(
                                                                notification,
                                                            )
                                                        }
                                                        disabled={
                                                            busyId !== null
                                                        }
                                                    >
                                                        {busyId ===
                                                        notification.id ? (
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
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <button
                                                            type="button"
                                                            className="notifications-page__delete"
                                                            disabled={
                                                                busyId !== null
                                                            }
                                                        >
                                                            <Trash2 aria-hidden="true" />
                                                            Hapus
                                                        </button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogTitle>
                                                            Hapus notifikasi
                                                            ini?
                                                        </DialogTitle>
                                                        <DialogDescription>
                                                            Notifikasi &ldquo;
                                                            {notification.title}
                                                            &rdquo; akan dihapus
                                                            permanen. Kamu tetap
                                                            bisa menerima
                                                            pengingat baru di
                                                            masa depan.
                                                        </DialogDescription>
                                                        <DialogFooter className="gap-2">
                                                            <DialogClose
                                                                asChild
                                                            >
                                                                <button
                                                                    type="button"
                                                                    className="notifications-page__cancel"
                                                                >
                                                                    Batal
                                                                </button>
                                                            </DialogClose>
                                                            <DialogClose
                                                                asChild
                                                            >
                                                                <button
                                                                    type="button"
                                                                    className="notifications-page__confirm"
                                                                    onClick={() =>
                                                                        remove(
                                                                            notification,
                                                                        )
                                                                    }
                                                                >
                                                                    Hapus
                                                                </button>
                                                            </DialogClose>
                                                        </DialogFooter>
                                                    </DialogContent>
                                                </Dialog>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </main>
            </div>

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
                showLauncher={false}
            />
        </>
    );
}
