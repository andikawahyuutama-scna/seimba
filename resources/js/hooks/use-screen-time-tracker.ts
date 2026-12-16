import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
    ScreenTimeTrackerEngine,
    type ScreenTimeTrackerState,
} from '@/lib/screen-time/screen-time-tracker';

export type ScreenTimeTrackerContextValue = ScreenTimeTrackerState;

export const ScreenTimeTrackerContext =
    createContext<ScreenTimeTrackerContextValue>({
        activeSeconds: 0,
        isRunning: false,
    });

export function useScreenTimeTrackerState(): ScreenTimeTrackerContextValue {
    return useContext(ScreenTimeTrackerContext);
}

type UseScreenTimeTrackerOptions = {
    userId: number | null;
    endpoint?: string;
};

export function useScreenTimeTracker({
    userId,
    endpoint = '/screen-time/activity',
}: UseScreenTimeTrackerOptions): ScreenTimeTrackerContextValue {
    const [state, setState] = useState<ScreenTimeTrackerState>({
        activeSeconds: 0,
        isRunning: false,
    });
    const engineRef = useRef<ScreenTimeTrackerEngine | null>(null);

    useEffect(() => {
        if (userId === null) {
            setState({ activeSeconds: 0, isRunning: false });

            return;
        }

        let active = true;
        const engine = new ScreenTimeTrackerEngine({
            userId,
            endpoint,
            onStateChange: (next) => {
                if (active) {
                    setState(next);
                }
            },
        });

        engineRef.current = engine;
        engine.start();

        return () => {
            active = false;
            engine.stop();

            if (engineRef.current === engine) {
                engineRef.current = null;
            }
        };
    }, [userId, endpoint]);

    return state;
}
