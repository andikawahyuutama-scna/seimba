import { useEffect, useRef, useState } from 'react';

export type ScreenTimeBeaconReason = 'hidden' | 'pagehide' | 'unmount';

type UseScreenTimeTrackerOptions = {
    recordedDate?: string;
    endpoint?: string;
    enabled?: boolean;
};

function getLocalDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function getCsrfToken(): string {
    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta instanceof HTMLMetaElement && meta.content) {
        return meta.content;
    }

    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export function useScreenTimeTracker({
    recordedDate,
    endpoint = '/screen-time/beacon',
    enabled = true,
}: UseScreenTimeTrackerOptions = {}) {
    const [activeSeconds, setActiveSeconds] = useState(0);
    const [isRunning, setIsRunning] = useState(false);

    const accumulatedMsRef = useRef(0);
    const lastTickMsRef = useRef<number | null>(null);
    const sentAtMsRef = useRef(0);

    const flushElapsed = () => {
        if (lastTickMsRef.current !== null) {
            const now = performance.now();
            accumulatedMsRef.current += Math.max(
                0,
                now - lastTickMsRef.current,
            );
            lastTickMsRef.current =
                document.visibilityState === 'visible' ? now : null;
        }
        setActiveSeconds(Math.floor(accumulatedMsRef.current / 1000));
    };

    const pauseTimer = () => {
        flushElapsed();
        lastTickMsRef.current = null;
        setIsRunning(false);
    };

    const resumeTimer = () => {
        if (!enabled || document.visibilityState !== 'visible') {
            return;
        }
        lastTickMsRef.current = performance.now();
        setIsRunning(true);
    };

    const sendBeaconSeconds = (reason: ScreenTimeBeaconReason) => {
        flushElapsed();

        const totalSeconds = Math.floor(accumulatedMsRef.current / 1000);
        const deltaSeconds = Math.max(0, totalSeconds - sentAtMsRef.current);

        if (deltaSeconds <= 0) {
            return;
        }

        const csrfToken = getCsrfToken();
        const payload = {
            recorded_date: recordedDate || getLocalDateString(),
            active_seconds: deltaSeconds,
            reason,
            _token: csrfToken,
        };

        const body = new Blob([JSON.stringify(payload)], {
            type: 'application/json',
        });

        const sent =
            typeof navigator.sendBeacon === 'function' &&
            navigator.sendBeacon(endpoint, body);

        if (sent) {
            sentAtMsRef.current = totalSeconds;
        } else {
            void fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify(payload),
                keepalive: true,
            });
            sentAtMsRef.current = totalSeconds;
        }
    };

    useEffect(() => {
        if (!enabled) {
            pauseTimer();
            return;
        }

        if (document.visibilityState === 'visible') {
            lastTickMsRef.current = performance.now();
            setIsRunning(true);
        }

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                pauseTimer();
                sendBeaconSeconds('hidden');
            } else {
                resumeTimer();
            }
        };

        const handlePageHide = () => {
            pauseTimer();
            sendBeaconSeconds('pagehide');
        };

        const intervalId = window.setInterval(() => {
            if (
                document.visibilityState === 'visible' &&
                lastTickMsRef.current !== null
            ) {
                flushElapsed();
            }
        }, 1000);

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', handlePageHide);

        return () => {
            window.clearInterval(intervalId);
            document.removeEventListener(
                'visibilitychange',
                handleVisibilityChange,
            );
            window.removeEventListener('pagehide', handlePageHide);
            pauseTimer();
            sendBeaconSeconds('unmount');
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, recordedDate, endpoint]);

    return {
        activeSeconds,
        isRunning,
        sendBeaconSeconds,
    };
}
