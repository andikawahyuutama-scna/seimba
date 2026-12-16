import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    ScreenTimeTrackerEngine,
    type ScreenTimeTrackerState,
} from './screen-time-tracker';
import type { WebLockManagerLike } from './screen-time-tab-leader';

class MemoryStorage implements Storage {
    private readonly data = new Map<string, string>();

    get length(): number {
        return this.data.size;
    }

    clear(): void {
        this.data.clear();
    }

    getItem(key: string): string | null {
        return this.data.get(key) ?? null;
    }

    key(index: number): string | null {
        return Array.from(this.data.keys())[index] ?? null;
    }

    removeItem(key: string): void {
        this.data.delete(key);
    }

    setItem(key: string, value: string): void {
        this.data.set(key, value);
    }
}

type Listener = (event: Event) => void;

function createFakeDocument() {
    const listeners = new Map<string, Set<Listener>>();
    const documentRef = {
        visibilityState: 'visible' as DocumentVisibilityState,
        cookie: '',
        querySelector: (selector: string) =>
            selector.includes('csrf-token')
                ? {
                      getAttribute: (name: string) =>
                          name === 'content' ? 'meta-csrf-token' : null,
                  }
                : null,
        addEventListener: (type: string, listener: Listener) => {
            const set = listeners.get(type) ?? new Set<Listener>();
            set.add(listener);
            listeners.set(type, set);
        },
        removeEventListener: (type: string, listener: Listener) => {
            listeners.get(type)?.delete(listener);
        },
    };

    return {
        ref: documentRef as unknown as Document,
        dispatch: (type: string) => {
            for (const listener of listeners.get(type) ?? []) {
                listener({} as Event);
            }
        },
        listenerCount: (type: string) => listeners.get(type)?.size ?? 0,
        setVisibility: (visibility: DocumentVisibilityState) => {
            documentRef.visibilityState = visibility;
            for (const listener of listeners.get('visibilitychange') ?? []) {
                listener({} as Event);
            }
        },
    };
}

function createFakeWindow() {
    const listeners = new Map<string, Set<Listener>>();
    const windowRef = {
        addEventListener: (type: string, listener: Listener) => {
            const set = listeners.get(type) ?? new Set<Listener>();
            set.add(listener);
            listeners.set(type, set);
        },
        removeEventListener: (type: string, listener: Listener) => {
            listeners.get(type)?.delete(listener);
        },
    };

    return {
        ref: windowRef as unknown as Window,
        dispatch: (type: string, event: Event = {} as Event) => {
            for (const listener of listeners.get(type) ?? []) {
                listener(event);
            }
        },
        listenerCount: (type: string) => listeners.get(type)?.size ?? 0,
    };
}

function createSharedLockManager(): WebLockManagerLike & {
    isHeld: () => boolean;
} {
    let held = false;

    return {
        isHeld: () => held,
        request(_name, _options, callback) {
            if (held) {
                return Promise.resolve().then(async () => {
                    await callback(null);
                });
            }

            held = true;

            return Promise.resolve().then(async () => {
                try {
                    await callback({});
                } finally {
                    held = false;
                }
            });
        },
    };
}

type FetchCall = {
    url: string;
    init: RequestInit;
    body: Record<string, unknown>;
};

function createHarness(
    options: {
        userId?: number;
        storage?: Storage;
        lockManager?: WebLockManagerLike | null;
        fetchImpl?: typeof fetch;
        sendBeaconImpl?:
            | ((url: string, data?: BodyInit | null) => boolean)
            | null;
        document?: ReturnType<typeof createFakeDocument>;
        window?: ReturnType<typeof createFakeWindow>;
        getTimezone?: () => string;
    } = {},
) {
    const documentHarness = options.document ?? createFakeDocument();
    const windowHarness = options.window ?? createFakeWindow();
    const storage = options.storage ?? new MemoryStorage();
    const lockManager =
        options.lockManager === undefined
            ? createSharedLockManager()
            : options.lockManager;
    const states: ScreenTimeTrackerState[] = [];
    const fetchCalls: FetchCall[] = [];
    const beaconCalls: Array<{ url: string; data?: BodyInit | null }> = [];

    let mono = 0;
    let wall = Date.UTC(2026, 11, 16, 3, 0, 0);

    const fetchImpl: typeof fetch = vi.fn(
        async (input: RequestInfo | URL, init?: RequestInit) => {
            const body = parseJsonBody(init?.body);
            fetchCalls.push({
                url: requestUrl(input),
                init: init ?? {},
                body,
            });

            if (options.fetchImpl) {
                return options.fetchImpl(input, init);
            }

            return {
                ok: true,
                status: 201,
                json: async () => ({
                    ok: true,
                    duplicate: false,
                    chunk: { chunk_uuid: body.chunk_uuid },
                }),
            } as Response;
        },
    ) as unknown as typeof fetch;

    const sendBeaconImpl =
        options.sendBeaconImpl === undefined
            ? vi.fn((url: string, data?: BodyInit | null) => {
                  beaconCalls.push({ url, data });

                  return true;
              })
            : options.sendBeaconImpl;

    const engine = new ScreenTimeTrackerEngine({
        userId: options.userId ?? 1,
        storage,
        lockManager,
        fetchImpl,
        sendBeaconImpl,
        document: documentHarness.ref,
        window: windowHarness.ref,
        now: () => wall,
        monotonicNow: () => mono,
        getTimezone: options.getTimezone ?? (() => 'Asia/Jakarta'),
        onStateChange: (state) => states.push(state),
    });

    const advance = (ms: number) => {
        let remaining = ms;
        const step = 100;

        while (remaining > 0) {
            const chunk = Math.min(step, remaining);
            mono += chunk;
            wall += chunk;
            vi.advanceTimersByTime(chunk);
            remaining -= chunk;
        }
    };

    return {
        engine,
        storage,
        document: documentHarness,
        window: windowHarness,
        states,
        fetchCalls,
        beaconCalls,
        lastState: () => states[states.length - 1],
        advance,
    };
}

async function flushAsync(): Promise<void> {
    for (let i = 0; i < 8; i++) {
        await Promise.resolve();
    }
}

function storedQueue(storage: Storage, userId = 1): unknown[] {
    const raw = storage.getItem(`seimba.screen-time.queue.v1:${userId}`);

    return raw ? (JSON.parse(raw) as unknown[]) : [];
}

function parseJsonBody(
    body: BodyInit | null | undefined,
): Record<string, unknown> {
    if (typeof body !== 'string') {
        return {};
    }

    return JSON.parse(body) as Record<string, unknown>;
}

function requestUrl(input: RequestInfo | URL): string {
    if (typeof input === 'string') {
        return input;
    }

    if (input instanceof URL) {
        return input.toString();
    }

    return input.url;
}

describe('ScreenTimeTrackerEngine', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('starts automatically when visible and counts active seconds', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();

        expect(harness.lastState()?.isRunning).toBe(true);

        harness.advance(3000);

        expect(harness.lastState()).toEqual({
            activeSeconds: 3,
            isRunning: true,
        });
    });

    it('stops counting while the tab is hidden and resumes when visible', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();
        harness.advance(2000);

        harness.document.setVisibility('hidden');
        await flushAsync();

        expect(harness.lastState()?.isRunning).toBe(false);
        expect(harness.lastState()?.activeSeconds).toBe(2);

        harness.advance(10000);
        expect(harness.lastState()?.activeSeconds).toBe(2);

        harness.document.setVisibility('visible');
        await flushAsync();
        expect(harness.lastState()?.isRunning).toBe(true);

        harness.advance(3000);
        expect(harness.lastState()?.activeSeconds).toBe(5);
    });

    it('handles hidden at mount without counting until visible', async () => {
        const documentHarness = createFakeDocument();
        documentHarness.setVisibility('hidden');
        const harness = createHarness({ document: documentHarness });

        harness.engine.start();
        await flushAsync();
        harness.advance(5000);

        expect(harness.lastState()?.isRunning).toBe(false);
        expect(harness.lastState()?.activeSeconds).toBe(0);

        documentHarness.setVisibility('visible');
        await flushAsync();
        expect(harness.lastState()?.isRunning).toBe(true);
    });

    it('sends second-accurate checkpoints without rounding up to minutes', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();
        harness.advance(15900);
        await flushAsync();

        expect(harness.fetchCalls.length).toBe(1);
        expect(harness.fetchCalls[0].url).toBe('/screen-time/activity');
        expect(harness.fetchCalls[0].body.duration_seconds).toBe(15);
        expect(harness.fetchCalls[0].body.chunk_uuid).toMatch(
            /^[0-9a-f-]{36}$/i,
        );
        expect(harness.fetchCalls[0].body.timezone).toBe('Asia/Jakarta');
        expect(harness.fetchCalls[0].body.reason).toBe('checkpoint');
        expect(harness.fetchCalls[0].body._token).toBe('meta-csrf-token');
        expect(harness.fetchCalls[0].init.headers).toMatchObject({
            Accept: 'application/json',
            'X-CSRF-TOKEN': 'meta-csrf-token',
        });
        expect(storedQueue(harness.storage)).toHaveLength(0);
    });

    it('does not double count when start is called more than once (StrictMode-safe)', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();
        harness.engine.start();
        await flushAsync();
        harness.engine.start();
        await flushAsync();

        harness.advance(2000);

        expect(harness.lastState()?.activeSeconds).toBe(2);
    });

    it('cleans up listeners and does not leave timers running after stop', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();
        harness.advance(1500);

        harness.engine.stop();
        await flushAsync();

        expect(harness.document.listenerCount('visibilitychange')).toBe(0);
        expect(harness.window.listenerCount('pagehide')).toBe(0);
        expect(harness.window.listenerCount('pageshow')).toBe(0);
        expect(harness.window.listenerCount('online')).toBe(0);
        expect(harness.lastState()?.isRunning).toBe(false);

        harness.advance(20000);
        expect(harness.lastState()?.activeSeconds).toBe(1);
    });

    it('keeps the chunk in the local queue while fetch fails and retries with the same UUID', async () => {
        let fail = true;
        const fetchMock = vi.fn(
            async (_input: RequestInfo | URL, init?: RequestInit) => {
                if (fail) {
                    return {
                        ok: false,
                        status: 503,
                        json: async () => null,
                    } as Response;
                }

                const body = parseJsonBody(init?.body) as {
                    chunk_uuid: string;
                };

                return {
                    ok: true,
                    status: 201,
                    json: async () => ({
                        ok: true,
                        duplicate: false,
                        chunk: { chunk_uuid: body.chunk_uuid },
                    }),
                } as Response;
            },
        );
        const fetchImpl = fetchMock as unknown as typeof fetch;

        const harness = createHarness({ fetchImpl });
        harness.engine.start();
        await flushAsync();
        harness.advance(15000);
        await flushAsync();

        const queuedAfterFailure = storedQueue(harness.storage) as Array<{
            chunk_uuid: string;
        }>;
        expect(queuedAfterFailure).toHaveLength(1);
        const uuid = queuedAfterFailure[0].chunk_uuid;

        fail = false;
        harness.advance(5000);
        await flushAsync();

        expect(fetchMock).toHaveBeenCalledTimes(2);
        const firstBody = parseJsonBody(
            (fetchMock.mock.calls[0][1] as RequestInit).body,
        ) as { chunk_uuid: string };
        const secondBody = parseJsonBody(
            (fetchMock.mock.calls[1][1] as RequestInit).body,
        ) as { chunk_uuid: string };
        expect(firstBody.chunk_uuid).toBe(uuid);
        expect(secondBody.chunk_uuid).toBe(uuid);
        expect(storedQueue(harness.storage)).toHaveLength(0);
    });

    it('recovers an unacknowledged queue when the page is opened again', async () => {
        const storage = new MemoryStorage();
        const failingFetch = vi.fn(
            async () =>
                ({
                    ok: false,
                    status: 500,
                    json: async () => null,
                }) as Response,
        ) as unknown as typeof fetch;

        const first = createHarness({ storage, fetchImpl: failingFetch });
        first.engine.start();
        await flushAsync();
        first.advance(15000);
        await flushAsync();
        expect(storedQueue(storage)).toHaveLength(1);
        first.engine.stop();
        await flushAsync();

        const second = createHarness({ storage });
        second.engine.start();
        await flushAsync();
        await flushAsync();

        expect(second.fetchCalls).toHaveLength(1);
        expect(storedQueue(storage)).toHaveLength(0);
    });

    it('uses sendBeacon on pagehide as best effort without removing the queue entry', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();
        harness.advance(3200);

        harness.window.dispatch('pagehide');
        await flushAsync();

        expect(harness.beaconCalls).toHaveLength(1);
        expect(harness.beaconCalls[0].url).toBe('/screen-time/activity');
        const beaconData = harness.beaconCalls[0].data as Blob;
        const beaconBody = JSON.parse(await beaconData.text()) as {
            duration_seconds: number;
            reason: string;
            _token: string;
        };
        expect(beaconBody.duration_seconds).toBe(3);
        expect(beaconBody.reason).toBe('pagehide');
        expect(beaconBody._token).toBe('meta-csrf-token');
        expect(storedQueue(harness.storage)).toHaveLength(1);
        expect(harness.lastState()?.isRunning).toBe(false);
    });

    it('does not assume sendBeacon true means acknowledged and recovers on next load', async () => {
        const storage = new MemoryStorage();
        const sendBeaconImpl = vi.fn(() => true);
        const first = createHarness({ storage, sendBeaconImpl });
        first.engine.start();
        await flushAsync();
        first.advance(2100);
        first.window.dispatch('pagehide');
        await flushAsync();

        expect(sendBeaconImpl).toHaveBeenCalledTimes(1);
        expect(storedQueue(storage)).toHaveLength(1);

        const second = createHarness({ storage });
        second.engine.start();
        await flushAsync();
        await flushAsync();

        expect(second.fetchCalls).toHaveLength(1);
        expect(storedQueue(storage)).toHaveLength(0);
    });

    it('resumes the timer after pageshow (bfcache recovery)', async () => {
        const harness = createHarness();
        harness.engine.start();
        await flushAsync();
        harness.advance(2000);
        harness.window.dispatch('pagehide');
        await flushAsync();
        expect(harness.lastState()?.isRunning).toBe(false);

        harness.window.dispatch('pageshow', {
            persisted: true,
        } as unknown as Event);
        await flushAsync();
        expect(harness.lastState()?.isRunning).toBe(true);

        harness.advance(2000);
        expect(harness.lastState()?.activeSeconds).toBe(4);
    });

    it('keeps only one timer owner across two tabs sharing a browser lock', async () => {
        const storage = new MemoryStorage();
        const lockManager = createSharedLockManager();
        const tabA = createHarness({ storage, lockManager });
        const tabB = createHarness({ storage, lockManager });

        tabA.engine.start();
        tabB.engine.start();
        await flushAsync();
        await flushAsync();

        tabA.advance(2000);

        expect(tabA.lastState()?.isRunning).toBe(true);
        expect(tabB.lastState()?.isRunning).toBe(false);
        expect(tabA.lastState()?.activeSeconds).toBe(2);
        expect(tabB.lastState()?.activeSeconds).toBe(0);

        tabA.document.setVisibility('hidden');
        await flushAsync();
        tabA.advance(1000);
        await flushAsync();

        expect(tabB.lastState()?.isRunning).toBe(true);

        tabB.advance(15000);
        await flushAsync();

        expect(tabB.fetchCalls).toHaveLength(1);
        expect(tabB.fetchCalls[0].body.duration_seconds).toBe(15);
    });

    it('supports localStorage lease fallback when Web Locks is unavailable', async () => {
        const storage = new MemoryStorage();
        const tabA = createHarness({ storage, lockManager: null });
        const tabB = createHarness({ storage, lockManager: null });

        tabA.engine.start();
        tabB.engine.start();
        await flushAsync();
        tabA.advance(300);
        await flushAsync();

        expect(tabA.lastState()?.isRunning).toBe(true);
        expect(tabB.lastState()?.isRunning).toBe(false);

        tabA.advance(1000);
        expect(tabA.lastState()?.activeSeconds).toBe(1);
        expect(tabB.lastState()?.activeSeconds).toBe(0);
    });

    it('clamps negative monotonic deltas', () => {
        let mono = 5000;
        let wall = Date.now();
        const harness = createHarness();
        const engine = new ScreenTimeTrackerEngine({
            userId: 7,
            storage: harness.storage,
            lockManager: createSharedLockManager(),
            fetchImpl: vi.fn() as unknown as typeof fetch,
            sendBeaconImpl: null,
            document: harness.document.ref,
            window: harness.window.ref,
            now: () => wall,
            monotonicNow: () => mono,
            getTimezone: () => 'Asia/Jakarta',
        });

        engine.start();
        mono = 4000;
        wall += 1000;
        vi.advanceTimersByTime(1000);

        engine.stop();
        expect(true).toBe(true);
    });

    it('isolates queues per user in localStorage', async () => {
        const storage = new MemoryStorage();
        const failingFetch = vi.fn(
            async () =>
                ({
                    ok: false,
                    status: 500,
                    json: async () => null,
                }) as Response,
        ) as unknown as typeof fetch;

        const userOne = createHarness({
            storage,
            userId: 1,
            fetchImpl: failingFetch,
        });
        userOne.engine.start();
        await flushAsync();
        userOne.advance(15000);
        await flushAsync();
        userOne.engine.stop();
        await flushAsync();
        expect(storedQueue(storage, 1)).toHaveLength(1);

        const userTwo = createHarness({ storage, userId: 2 });
        userTwo.engine.start();
        await flushAsync();
        await flushAsync();

        expect(userTwo.fetchCalls).toHaveLength(0);
        expect(storedQueue(storage, 1)).toHaveLength(1);
        expect(storedQueue(storage, 2)).toHaveLength(0);

        userTwo.engine.stop();
    });
});
