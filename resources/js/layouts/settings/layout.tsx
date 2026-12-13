import { Link } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import { useState } from 'react';
import '../../../css/dashboard.css';
import '../../../css/settings.css';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profil',
        href: edit(),
        icon: null,
    },
    {
        title: 'Keamanan',
        href: editSecurity(),
        icon: null,
    },
    {
        title: 'Tampilan',
        href: editAppearance(),
        icon: null,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const [assistantOpen, setAssistantOpen] = useState(false);

    return (
        <div className="settings-light-theme">
            <div className="seimba-dashboard settings-page">
                <SeimbaSidebar
                    activePage="settings"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header settings-page__header">
                        <div>
                            <span>PENGATURAN AKUN</span>
                            <h1>Pengaturan</h1>
                            <p>Kelola profil, keamanan, dan tampilan akunmu.</p>
                        </div>
                        <div className="seimba-dashboard__header-actions">
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="settings-page__content">
                        <aside>
                            <nav
                                className="settings-page__nav"
                                aria-label="Pengaturan akun"
                            >
                                {sidebarNavItems.map((item) => (
                                    <Link
                                        key={toUrl(item.href)}
                                        href={item.href}
                                        className={cn('settings-page__tab', {
                                            'is-active': isCurrentOrParentUrl(
                                                item.href,
                                            ),
                                        })}
                                    >
                                        {item.icon && (
                                            <item.icon aria-hidden="true" />
                                        )}
                                        <span>{item.title}</span>
                                    </Link>
                                ))}
                            </nav>
                        </aside>

                        <div className="settings-page__body">{children}</div>
                    </div>
                </main>

                <SeimbaAiAssistant
                    open={assistantOpen}
                    onOpenChange={setAssistantOpen}
                    showLauncher={false}
                />
            </div>
        </div>
    );
}
