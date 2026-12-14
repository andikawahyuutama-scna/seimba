import { useEffect, useState } from 'react';

const WILT_AFTER_MS = 12 * 60 * 60 * 1000;

export function useGardenWiltStatus(
    initialWilted: boolean,
    lastActivityAt: string | null,
    hasPlants: boolean,
): boolean {
    const [isWilted, setIsWilted] = useState(initialWilted);

    useEffect(() => {
        if (!hasPlants || lastActivityAt === null) {
            setIsWilted(false);

            return;
        }

        const lastActivityMs = Date.parse(lastActivityAt);

        if (!Number.isFinite(lastActivityMs)) {
            setIsWilted(initialWilted);

            return;
        }

        const timeUntilWilt = lastActivityMs + WILT_AFTER_MS - Date.now();
        setIsWilted(timeUntilWilt <= 0);

        if (timeUntilWilt <= 0) {
            return;
        }

        const timer = window.setTimeout(() => setIsWilted(true), timeUntilWilt);

        return () => window.clearTimeout(timer);
    }, [hasPlants, initialWilted, lastActivityAt]);

    return isWilted;
}
