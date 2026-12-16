import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    Bell,
    CircleHelp,
    Clock3,
    LayoutDashboard,
    Leaf,
    ListTodo,
    MonitorSmartphone,
    Settings,
    ShieldCheck,
    Smartphone,
    Smile,
    Sprout,
} from 'lucide-react';
import { useScreenTimeTracker } from '@/hooks/use-screen-time-tracker';
import type { NotificationCenterShared } from '@/types';

const navigation = [
    {
        title: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
        key: 'dashboard',
    },
    {
        title: 'Mood & Energy',
        href: '/mood-energy',
        icon: Smile,
        key: 'mood-energy',
    },
    {
        title: 'Smart Task Planner',
        href: '/task-planner',
        icon: ListTodo,
        key: 'task-planner',
    },
    {
        title: 'Screen Time',
        href: '/screen-time',
        icon: MonitorSmartphone,
        key: 'screen-time',
    },
    {
        title: 'Digital Detox Quest',
        href: '/digital-detox',
        icon: Smartphone,
        key: 'digital-detox',
    },
    {
        title: 'SEIMBA Garden',
        href: '/seimba-garden',
        icon: Sprout,
        key: 'seimba-garden',
    },
    {
        title: 'Personal Insight Report',
        href: '/personal-insight',
        icon: Activity,
        key: 'personal-insight',
    },
    {
        title: 'Notifikasi',
        href: '/notifications',
        icon: Bell,
        key: 'notifications',
    },
    {
        title: 'Privasi & Data',
        href: '/privacy',
        icon: ShieldCheck,
        key: 'privacy',
    },
    {
        title: 'Pengaturan',
        href: '/settings/profile',
        icon: Settings,
        key: 'settings',
    },
];

type Props = {
    activePage:
        | 'dashboard'
        | 'mood-energy'
        | 'task-planner'
        | 'screen-time'
        | 'digital-detox'
        | 'seimba-garden'
        | 'personal-insight'
        | 'notifications'
        | 'privacy'
        | 'settings'
        | 'profile';
    onOpenAssistant: () => void;
};

function formatDurationClock(totalSeconds: number): string {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;

    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function SeimbaSidebar({ activePage, onOpenAssistant }: Props) {
    const page = usePage();
    const { notificationCenter, today } = page.props as {
        notificationCenter: NotificationCenterShared;
        today?: string;
    };

    const liveTracker = useScreenTimeTracker({
        recordedDate: today,
        endpoint: '/screen-time/beacon',
        enabled: true,
    });

    return (
        <aside className="seimba-dashboard__sidebar">
            <Link href="/dashboard" className="seimba-dashboard__brand">
                <span className="seimba-dashboard__brand-icon">
                    <Leaf aria-hidden="true" />
                </span>
                <span>
                    <strong>SEIMBA</strong>
                    <small>Hari yang lebih seimbang</small>
                </span>
            </Link>

            <nav className="seimba-dashboard__nav" aria-label="Navigasi utama">
                {navigation.map(({ title, href, icon: Icon, key }) => {
                    const className =
                        key === activePage ? 'is-active' : undefined;

                    return href ? (
                        <Link
                            key={key}
                            href={href}
                            className={className}
                            aria-label={
                                key === 'notifications' &&
                                notificationCenter.unreadCount > 0
                                    ? `${title}, ${notificationCenter.unreadCount} belum dibaca`
                                    : undefined
                            }
                            aria-current={
                                key === activePage ? 'page' : undefined
                            }
                        >
                            <Icon aria-hidden="true" />
                            <span>{title}</span>
                            {key === 'notifications' &&
                                notificationCenter.unreadCount > 0 && (
                                    <span className="seimba-dashboard__nav-badge">
                                        {notificationCenter.unreadCount}
                                    </span>
                                )}
                        </Link>
                    ) : (
                        <span
                            key={key}
                            className="is-disabled"
                            aria-disabled="true"
                            title="Fitur akan segera hadir"
                        >
                            <Icon aria-hidden="true" />
                            <span>{title}</span>
                        </span>
                    );
                })}
            </nav>

            <div className="seimba-dashboard__sidebar-footer">
                <div
                    className={`seimba-dashboard__sidebar-tracker ${
                        liveTracker.isRunning ? 'is-running' : 'is-paused'
                    }`}
                    title="Waktu layar aktif sesi ini"
                >
                    <Clock3
                        className="seimba-dashboard__sidebar-tracker-icon"
                        aria-hidden="true"
                    />
                    <span className="seimba-dashboard__sidebar-tracker-label">
                        Sesi
                    </span>
                    <strong className="seimba-dashboard__sidebar-tracker-time">
                        {formatDurationClock(liveTracker.activeSeconds)}
                    </strong>
                    <span className="seimba-dashboard__sidebar-tracker-status">
                        {liveTracker.isRunning ? 'Jalan' : 'Dijeda'}
                    </span>
                </div>

                <button
                    className="seimba-dashboard__sidebar-help"
                    type="button"
                    onClick={onOpenAssistant}
                >
                    <CircleHelp aria-hidden="true" />
                    Bantuan
                </button>
            </div>
        </aside>
    );
}
