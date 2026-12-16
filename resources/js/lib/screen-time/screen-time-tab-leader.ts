import { generateUuid } from './uuid';

export type WebLockManagerLike = {
    request(
        name: string,
        options: { mode: 'exclusive'; ifAvailable?: boolean },
        callback: (lock: unknown) => Promise<void> | void,
    ): Promise<void>;
};

type TabLeaderOptions = {
    onAcquired: () => void;
    onReleased: () => void;
    storage?: Storage | null;
    now?: () => number;
    tabId?: string;
    lockManager?: WebLockManagerLike | null;
};

type Lease = {
    tabId: string;
    expiresAt: number;
};

const WEB_LOCK_NAME = 'seimba-screen-time-tracker';
const FALLBACK_LEASE_KEY = 'seimba:screen-time:leader';
const FALLBACK_CHANNEL = 'seimba-screen-time-leader';
const LEASE_MS = 5000;
const POLL_MS = 1000;
const VERIFY_MS = 200;

function defaultStorage(): Storage | null {
    try {
        return typeof globalThis.localStorage !== 'undefined'
            ? globalThis.localStorage
            : null;
    } catch {
        return null;
    }
}

function defaultLockManager(): WebLockManagerLike | null {
    const nav = (
        globalThis as {
            navigator?: Navigator & { locks?: unknown };
        }
    ).navigator;
    const locks = nav?.locks;

    if (locks && typeof (locks as WebLockManagerLike).request === 'function') {
        return locks as WebLockManagerLike;
    }

    return null;
}

/**
 * Elects one visible tab per browser as the timer owner.
 *
 * Web Locks API is used when available. Otherwise a localStorage lease with
 * verification plus BroadcastChannel notifications keeps a single owner with
 * minimal overlap during tab switches.
 */
export class ScreenTimeTabLeader {
    private readonly onAcquired: () => void;
    private readonly onReleased: () => void;
    private readonly storage: Storage | null;
    private readonly now: () => number;
    private readonly tabId: string;
    private readonly lockManager: WebLockManagerLike | null;

    private active = false;
    private owned = false;
    private acquiring = false;

    private pollTimer: ReturnType<typeof setInterval> | null = null;
    private verifyTimer: ReturnType<typeof setTimeout> | null = null;
    private releaseResolver: (() => void) | null = null;

    private channel: BroadcastChannel | null = null;

    constructor(options: TabLeaderOptions) {
        this.onAcquired = options.onAcquired;
        this.onReleased = options.onReleased;
        this.storage =
            options.storage === undefined ? defaultStorage() : options.storage;
        this.now = options.now ?? (() => Date.now());
        this.tabId = options.tabId ?? generateUuid();
        this.lockManager =
            options.lockManager === undefined
                ? defaultLockManager()
                : options.lockManager;
    }

    start(): void {
        if (this.active) {
            return;
        }

        this.active = true;

        if (this.lockManager) {
            this.startWebLocks();
        } else {
            this.startFallback();
        }
    }

    stop(): void {
        if (!this.active) {
            return;
        }

        this.active = false;

        if (this.pollTimer !== null) {
            clearInterval(this.pollTimer);
            this.pollTimer = null;
        }

        if (this.lockManager) {
            this.releaseResolver?.();
            return;
        }

        this.stopFallback();
    }

    private startWebLocks(): void {
        const manager = this.lockManager;

        if (!manager) {
            return;
        }

        const attempt = () => {
            if (
                !this.active ||
                this.owned ||
                this.acquiring ||
                this.lockManager === null
            ) {
                return;
            }

            this.acquiring = true;

            void Promise.resolve(
                manager.request(
                    WEB_LOCK_NAME,
                    { mode: 'exclusive', ifAvailable: true },
                    async (lock) => {
                        this.acquiring = false;

                        if (!lock || !this.active || this.owned) {
                            return;
                        }

                        this.owned = true;
                        const released = new Promise<void>((resolve) => {
                            this.releaseResolver = resolve;
                        });

                        this.onAcquired();
                        await released;

                        this.releaseResolver = null;
                        this.owned = false;
                        this.onReleased();
                    },
                ),
            ).catch(() => {
                this.acquiring = false;
            });
        };

        attempt();
        this.pollTimer = setInterval(attempt, POLL_MS);
    }

    private startFallback(): void {
        if (typeof BroadcastChannel !== 'undefined') {
            try {
                this.channel = new BroadcastChannel(FALLBACK_CHANNEL);
                this.channel.addEventListener(
                    'message',
                    this.handleChannelMessage,
                );
            } catch {
                this.channel = null;
            }
        }

        if (typeof window !== 'undefined') {
            window.addEventListener('storage', this.handleStorageEvent);
        }

        this.attemptFallback();
        this.pollTimer = setInterval(() => {
            if (!this.active) {
                return;
            }

            if (this.owned) {
                this.renewFallback();
            } else if (!this.acquiring) {
                this.attemptFallback();
            }
        }, POLL_MS);
    }

    private stopFallback(): void {
        if (this.verifyTimer !== null) {
            clearTimeout(this.verifyTimer);
            this.verifyTimer = null;
        }

        if (typeof window !== 'undefined') {
            window.removeEventListener('storage', this.handleStorageEvent);
        }

        if (this.channel) {
            this.channel.removeEventListener(
                'message',
                this.handleChannelMessage,
            );
            this.channel.close();
            this.channel = null;
        }

        const lease = this.readLease();
        const wasOwned = this.owned;
        const ownsLease = lease?.tabId === this.tabId;

        if (ownsLease) {
            try {
                this.storage?.removeItem(FALLBACK_LEASE_KEY);
            } catch {
                // Storage can be unavailable in private mode.
            }
        }

        if (wasOwned || ownsLease) {
            this.broadcast({ type: 'release', tabId: this.tabId });
        }

        this.owned = false;
        this.acquiring = false;

        if (wasOwned) {
            this.onReleased();
        }
    }

    private attemptFallback(): void {
        if (!this.active || this.owned || this.acquiring) {
            return;
        }

        const now = this.now();
        const lease = this.readLease();

        if (lease && lease.tabId !== this.tabId && lease.expiresAt > now) {
            return;
        }

        this.acquiring = true;
        this.writeLease({ tabId: this.tabId, expiresAt: now + LEASE_MS });

        this.verifyTimer = setTimeout(() => {
            this.verifyTimer = null;

            if (!this.active || this.owned) {
                this.acquiring = false;
                return;
            }

            const confirmed = this.readLease();

            if (
                confirmed?.tabId === this.tabId &&
                confirmed.expiresAt > this.now()
            ) {
                this.owned = true;
                this.acquiring = false;
                this.broadcast({ type: 'leader', tabId: this.tabId });
                this.onAcquired();
            } else {
                this.acquiring = false;
            }
        }, VERIFY_MS);
    }

    private renewFallback(): void {
        if (!this.owned) {
            return;
        }

        const now = this.now();
        const lease = this.readLease();

        if (lease && lease.tabId !== this.tabId && lease.expiresAt > now) {
            this.owned = false;
            this.onReleased();
            return;
        }

        this.writeLease({ tabId: this.tabId, expiresAt: now + LEASE_MS });
    }

    private readLease(): Lease | null {
        if (!this.storage) {
            return null;
        }

        try {
            const raw = this.storage.getItem(FALLBACK_LEASE_KEY);

            if (!raw) {
                return null;
            }

            const parsed = JSON.parse(raw) as unknown;

            if (
                parsed &&
                typeof parsed === 'object' &&
                typeof (parsed as Lease).tabId === 'string' &&
                typeof (parsed as Lease).expiresAt === 'number'
            ) {
                return parsed as Lease;
            }
        } catch {
            // Ignore corrupt storage and treat the lease as absent.
        }

        return null;
    }

    private writeLease(lease: Lease): void {
        try {
            this.storage?.setItem(FALLBACK_LEASE_KEY, JSON.stringify(lease));
        } catch {
            // Storage failures fall back to in-memory ownership only.
        }
    }

    private handleChannelMessage = (event: MessageEvent): void => {
        const data = event.data as { tabId?: unknown } | null;

        if (
            data &&
            typeof data.tabId === 'string' &&
            data.tabId !== this.tabId &&
            this.active &&
            !this.owned &&
            !this.acquiring
        ) {
            this.attemptFallback();
        }
    };

    private handleStorageEvent = (event: StorageEvent): void => {
        if (
            event.key !== FALLBACK_LEASE_KEY ||
            !this.active ||
            this.owned ||
            this.acquiring
        ) {
            return;
        }

        this.attemptFallback();
    };

    private broadcast(message: { type: string; tabId: string }): void {
        try {
            this.channel?.postMessage(message);
        } catch {
            // Ignore closed channel errors.
        }
    }
}
