import { Link } from '@inertiajs/react';

type NotificationCategoryOption = {
    value: string;
    label: string;
};

type NotificationTabsProps = {
    categories: NotificationCategoryOption[];
    categoryCounts: Record<string, number>;
    activeCategory: string | null;
    allTotal: number;
};

export default function NotificationTabs({
    categories,
    categoryCounts,
    activeCategory,
    allTotal,
}: NotificationTabsProps) {
    return (
        <nav
            className="notifications-page__tabs"
            aria-label="Filter kategori notifikasi"
        >
            <Link
                href="/notifications"
                className={activeCategory === null ? 'is-active' : undefined}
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
                    <span>{categoryCounts[category.value] ?? 0}</span>
                </Link>
            ))}
        </nav>
    );
}
