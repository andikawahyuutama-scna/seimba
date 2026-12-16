import { createInertiaApp } from '@inertiajs/react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { SeimbaDemoProvider } from '@/components/seimba-demo-context';
import ScreenTimeTrackerProvider from '@/components/screen-time-tracker-provider';
import { registerServiceWorker } from '@/lib/push';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'dashboard':
            case name === 'mood-energy':
            case name === 'mood-energy-history':
            case name === 'task-planner':
            case name === 'screen-time':
            case name === 'digital-detox':
            case name === 'seimba-garden':
            case name === 'personal-insight':
            case name === 'profile':
            case name === 'notifications':
            case name === 'privacy':
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app, { page }) {
        const auth = (
            page.props as {
                auth?: {
                    user?: {
                        id: number;
                        email_verified_at?: string | null;
                    } | null;
                };
            }
        ).auth;

        return (
            <SeimbaDemoProvider>
                <ScreenTimeTrackerProvider initialUser={auth?.user ?? null}>
                    <TooltipProvider delayDuration={0}>
                        {app}
                        <Toaster />
                    </TooltipProvider>
                </ScreenTimeTrackerProvider>
            </SeimbaDemoProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();

// Register the PWA service worker without touching SeimbaDemoProvider.
registerServiceWorker();
