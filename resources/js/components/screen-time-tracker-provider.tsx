import { router } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import {
    ScreenTimeTrackerContext,
    useScreenTimeTracker,
} from '@/hooks/use-screen-time-tracker';

type TrackerUser = {
    id: number;
    email_verified_at?: string | null;
} | null;

type PageWithAuth = {
    props?: {
        auth?: {
            user?: TrackerUser;
        };
    };
};

type Props = {
    initialUser: TrackerUser;
    children: ReactNode;
};

export default function ScreenTimeTrackerProvider({
    initialUser,
    children,
}: Props) {
    const [user, setUser] = useState<TrackerUser>(initialUser);

    useEffect(() => {
        const syncUser = (page: PageWithAuth | undefined | null) => {
            setUser(page?.props?.auth?.user ?? null);
        };

        const removeNavigate = router.on('navigate', (event) => {
            syncUser(event.detail.page as unknown as PageWithAuth);
        });
        const removeSuccess = router.on('success', (event) => {
            syncUser(event.detail.page as unknown as PageWithAuth);
        });

        return () => {
            removeNavigate();
            removeSuccess();
        };
    }, []);

    const verifiedUser =
        user && user.email_verified_at ? { id: user.id } : null;

    const state = useScreenTimeTracker({
        userId: verifiedUser?.id ?? null,
    });

    return (
        <ScreenTimeTrackerContext.Provider value={state}>
            {children}
        </ScreenTimeTrackerContext.Provider>
    );
}
