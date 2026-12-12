import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    Bell,
    CircleHelp,
    LayoutDashboard,
    Leaf,
    LogOut,
    ListTodo,
    MonitorSmartphone,
    ShieldCheck,
    Smartphone,
    Smile,
    Sprout,
} from 'lucide-react';
import { logout } from '@/routes';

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
        | 'profile';
    onOpenAssistant: () => void;
};

export default function SeimbaSidebar({ activePage, onOpenAssistant }: Props) {
    const { auth } = usePage().props;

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
                            aria-current={
                                key === activePage ? 'page' : undefined
                            }
                        >
                            <Icon aria-hidden="true" />
                            <span>{title}</span>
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
                <button
                    className="seimba-dashboard__sidebar-help"
                    type="button"
                    onClick={onOpenAssistant}
                >
                    <CircleHelp aria-hidden="true" />
                    Bantuan
                </button>
                {auth.user && (
                    <Link
                        href={logout()}
                        as="button"
                        className="seimba-dashboard__logout"
                    >
                        <LogOut aria-hidden="true" />
                        Keluar
                    </Link>
                )}
            </div>
        </aside>
    );
}
