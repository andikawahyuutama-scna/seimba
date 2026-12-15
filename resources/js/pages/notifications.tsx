import { Head, Link, usePage } from '@inertiajs/react';
import { CheckCheck, Loader2 } from 'lucide-react';
import { useState } from 'react';
import '../../css/dashboard.css';
import '../../css/notifications.css';
import NotificationEmptyState from '@/components/notifications/notification-empty-state';
import NotificationItemCard from '@/components/notifications/notification-item-card';
import NotificationSummary from '@/components/notifications/notification-summary';
import NotificationTabs from '@/components/notifications/notification-tabs';
import { useNotifications } from '@/components/notifications/use-notifications';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import type { NotificationCenterPageProps } from '@/types';

export default function NotificationsPage() {
    const page = usePage();
    const {
        notifications,
        unreadCount,
        categoryCounts,
        activeCategory,
        categories,
        currentPage,
        lastPage,
    } = page.props as unknown as NotificationCenterPageProps;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const { busyId, markingAll, error, markAllRead, markRead, remove } =
        useNotifications(unreadCount);

    const allTotal = Object.values(categoryCounts).reduce(
        (total, count) => total + count,
        0,
    );
    const pageHref = (nextPage: number) => {
        const params = new URLSearchParams();

        if (activeCategory !== null) {
            params.set('category', activeCategory);
        }

        params.set('page', String(nextPage));

        return `/notifications?${params.toString()}`;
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
                                Tinjau pengingat tugas, check-in harian, dan
                                kebiasaan digital di sini. Tandai yang sudah
                                dibaca atau hapus notifikasi yang tidak lagi
                                diperlukan.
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
                        <NotificationSummary
                            unreadCount={unreadCount}
                            allTotal={allTotal}
                        />

                        {error && (
                            <p
                                className="notifications-page__error"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        <NotificationTabs
                            categories={categories}
                            categoryCounts={categoryCounts}
                            activeCategory={activeCategory}
                            allTotal={allTotal}
                        />

                        {notifications.length === 0 ? (
                            <NotificationEmptyState />
                        ) : (
                            <ul className="notifications-page__list">
                                {notifications.map((notification) => (
                                    <NotificationItemCard
                                        key={notification.id}
                                        notification={notification}
                                        busyId={busyId}
                                        onMarkRead={markRead}
                                        onRemove={remove}
                                    />
                                ))}
                            </ul>
                        )}

                        {lastPage > 1 && (
                            <nav
                                className="notifications-page__pagination"
                                aria-label="Halaman riwayat notifikasi"
                            >
                                {currentPage > 1 ? (
                                    <Link
                                        href={pageHref(currentPage - 1)}
                                        preserveScroll
                                    >
                                        Sebelumnya
                                    </Link>
                                ) : (
                                    <span aria-disabled="true">Sebelumnya</span>
                                )}
                                <span>
                                    Halaman {currentPage} dari {lastPage}
                                </span>
                                {currentPage < lastPage ? (
                                    <Link
                                        href={pageHref(currentPage + 1)}
                                        preserveScroll
                                    >
                                        Berikutnya
                                    </Link>
                                ) : (
                                    <span aria-disabled="true">Berikutnya</span>
                                )}
                            </nav>
                        )}
                    </div>
                </main>
            </div>

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
