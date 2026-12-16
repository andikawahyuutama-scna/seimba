import {
    ScreenTimeTabLeader,
    type WebLockManagerLike,
} from './screen-time-tab-leader';
import { generateUuid } from './uuid';

export type ScreenTimeChunkReason =
    | 'checkpoint'
    | 'hidden'
    | 'pagehide'
    | 'unmount'
    | 'logout'
    | 'midnight';

export type QueuedScreenTimeChunk = {
    chunk_uuid: string;
    started_at: string;
    ended_at: string;
    duration_seconds: number;
    timezone: string;
    reason: ScreenTimeChunkReason;
};

export type ScreenTimeTrackerState = {
    activeSeconds: number;
    isRunning: boolean;
};

type ScreenTimeTrackerOptions = {
    userId: number;
    endpoint?: string;
    onStateChange?: (state: ScreenTimeTrackerState) => void;
    storage?: Storage | null;
    fetchImpl?: typeof fetch;
    sendBeaconImpl?: ((url: string, data?: BodyInit | null) => boolean) | null;
    now?: () => number;
    monotonicNow?: () => number;
    document?: Document;
    window?: Window;
    navigator?: Navigator;
    lockManager?: WebLockManagerLike | null;
    tabId?: string;
    getCsrfToken?: () => string;
    getTimezone?: () => string;
};

type StoredChunk = QueuedScreenTimeChunk;

const TICK_INTERVAL_MS = 1000;
const CHECKPOINT_INTERVAL_MS = 15000;
const MAX_CHUNK_SECONDS = 300;
const MAX_QUEUE_LENGTH = 500;
const MAX_BEACON_CHUNKS = 25;
const RETRY_BASE_MS = 5000;
const RETRY_MAX_MS = 60000;
const QUEUE_STORAGE_PREFIX = 'seimba.screen-time.queue.v1';
const CHUNK_REASONS: readonly ScreenTimeChunkReason[] = [
    'checkpoint',
    'hidden',
    'pagehide',
    'unmount',
    'logout',
    'midnight',
];

function defaultStorage(): Storage | null {
    try {
        return typeof globalThis.localStorage !== 'undefined'
            ? globalThis.localStorage
            : null;
    } catch {
        return null;
    }
}

function detectTimezone(): string {
    try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

        if (typeof timezone === 'string' && timezone.length > 0) {
            return timezone;
        }
    } catch {
        // Fall through to the project default.
    }

    return 'Asia/Jakarta';
}

function localDateString(timestampMs: number): string {
    const date = new Date(timestampMs);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function readCookie(name: string): string {
    if (typeof document === 'undefined' || !document.cookie) {
        return '';
    }

    const match = document.cookie.match(
        new RegExp(`(?:^|;\\s*)${name}=([^;]+)`),
    );

    return match ? decodeURIComponent(match[1]) : '';
}

function isValidStoredChunk(value: unknown): value is StoredChunk {
    if (!value || typeof value !== 'object') {
        return false;
    }

    const chunk = value as Partial<StoredChunk>;

    return (
        typeof chunk.chunk_uuid === 'string' &&
        typeof chunk.started_at === 'string' &&
        typeof chunk.ended_at === 'string' &&
        typeof chunk.duration_seconds === 'number' &&
        Number.isInteger(chunk.duration_seconds) &&
        chunk.duration_seconds > 0 &&
        typeof chunk.timezone === 'string' &&
        typeof chunk.reason === 'string' &&
        CHUNK_REASONS.includes(chunk.reason as ScreenTimeChunkReason)
    );
}

/**
 * Browser-side Web Screen Time tracker.
 *
 * - Measures active time with performance.now() while the document is visible.
 * - Only one tab per browser owns the timer (Web Locks / localStorage lease).
 * - Emits second-accurate chunks every 15 seconds and on lifecycle events.
 * - Stores unacknowledged chunks in a per-user localStorage queue and retries
 *   with the same idempotency UUID until the server returns an ACK.
 */
export class ScreenTimeTrackerEngine {
    private readonly userId: number;
    private readonly endpoint: string;
    private readonly onStateChange?: (state: ScreenTimeTrackerState) => void;
    private readonly storage: Storage | null;
    private readonly fetchImpl:
        | ((input: RequestInfo | URL, init?: RequestInit) => Promise<Response>)
        | null;
    private readonly sendBeaconImpl:
        | ((url: string, data?: BodyInit | null) => boolean)
        | null;
    private readonly wallNow: () => number;
    private readonly monoNow: () => number;
    private readonly documentRef: Document | null;
    private readonly windowRef: Window | null;
    private readonly lockManager?: WebLockManagerLike | null;
    private readonly tabId?: string;
    private readonly csrfTokenProvider: () => string;
    private readonly timezone: string;

    private started = false;
    private running = false;
    private leaderOwned = false;
    private leader: ScreenTimeTabLeader | null = null;

    private lastTickMono: number | null = null;
    private pendingActiveMs = 0;
    private sessionActiveMs = 0;
    private windowStartWallMs: number | null = null;
    private currentLocalDate = '';

    private tickTimer: ReturnType<typeof setInterval> | null = null;
    private checkpointTimer: ReturnType<typeof setInterval> | null = null;
    private retryTimer: ReturnType<typeof setTimeout> | null = null;
    private retryDelayMs = RETRY_BASE_MS;

    private queue: StoredChunk[] = [];
    private flushing = false;

    private lastEmitted: ScreenTimeTrackerState | null = null;

    constructor(options: ScreenTimeTrackerOptions) {
        this.userId = options.userId;
        this.endpoint = options.endpoint ?? '/screen-time/activity';
        this.onStateChange = options.onStateChange;
        this.storage =
            options.storage === undefined ? defaultStorage() : options.storage;
        this.fetchImpl =
            options.fetchImpl ??
            (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
        this.sendBeaconImpl =
            options.sendBeaconImpl === undefined
                ? this.bindDefaultSendBeacon(options.navigator)
                : options.sendBeaconImpl;
        this.wallNow = options.now ?? (() => Date.now());
        this.monoNow =
            options.monotonicNow ??
            (() =>
                typeof performance !== 'undefined'
                    ? performance.now()
                    : Date.now());
        this.documentRef =
            options.document ??
            (typeof document !== 'undefined' ? document : null);
        this.windowRef =
            options.window ?? (typeof window !== 'undefined' ? window : null);
        this.lockManager = options.lockManager;
        this.tabId = options.tabId;
        this.csrfTokenProvider =
            options.getCsrfToken ?? (() => readCookie('XSRF-TOKEN'));
        this.timezone = options.getTimezone?.() ?? detectTimezone();
    }

    private bindDefaultSendBeacon(
        navigatorRef?: Navigator,
    ): ((url: string, data?: BodyInit | null) => boolean) | null {
        const nav =
            navigatorRef ??
            (typeof navigator !== 'undefined' ? navigator : undefined);

        if (!nav || typeof nav.sendBeacon !== 'function') {
            return null;
        }

        return (url, data) => nav.sendBeacon(url, data ?? null);
    }

    start(): void {
        if (this.started) {
            return;
        }

        this.started = true;

        if (!this.documentRef || !this.windowRef) {
            return;
        }

        this.documentRef.addEventListener(
            'visibilitychange',
            this.handleVisibilityChange,
        );
        this.windowRef.addEventListener('pagehide', this.handlePageHide);
        this.windowRef.addEventListener('pageshow', this.handlePageShow);
        this.windowRef.addEventListener('online', this.handleOnline);

        this.leader = new ScreenTimeTabLeader({
            onAcquired: () => this.handleLeaderAcquired(),
            onReleased: () => this.handleLeaderReleased(),
            storage: this.storage,
            now: this.wallNow,
            tabId: this.tabId,
            lockManager: this.lockManager,
        });

        if (this.isVisible()) {
            this.leader.start();
        }

        this.emitState();
    }

    stop(): void {
        if (!this.started) {
            return;
        }

        this.started = false;
        this.detachListeners();

        this.pause('unmount', true);
        this.leader?.stop();
        this.leader = null;
        this.clearRetryTimer();
        this.emitState();
    }

    private detachListeners(): void {
        if (!this.documentRef || !this.windowRef) {
            return;
        }

        this.documentRef.removeEventListener(
            'visibilitychange',
            this.handleVisibilityChange,
        );
        this.windowRef.removeEventListener('pagehide', this.handlePageHide);
        this.windowRef.removeEventListener('pageshow', this.handlePageShow);
        this.windowRef.removeEventListener('online', this.handleOnline);
    }

    private handleVisibilityChange = (): void => {
        if (!this.started) {
            return;
        }

        if (this.isVisible()) {
            this.leader?.start();
        } else {
            this.pause('hidden', false);
            this.leader?.stop();
        }
    };

    private handlePageHide = (): void => {
        if (!this.started) {
            return;
        }

        this.pause('pagehide', true);
        this.leader?.stop();
    };

    private handlePageShow = (): void => {
        if (!this.started) {
            return;
        }

        if (this.isVisible()) {
            this.leader?.start();
        }
    };

    private handleOnline = (): void => {
        if (!this.started) {
            return;
        }

        this.retryDelayMs = RETRY_BASE_MS;
        this.clearRetryTimer();

        if (this.leaderOwned && this.queue.length > 0) {
            void this.flushQueue();
        }
    };

    private isVisible(): boolean {
        return (
            this.documentRef !== null &&
            this.documentRef.visibilityState === 'visible'
        );
    }

    private handleLeaderAcquired(): void {
        if (!this.started) {
            return;
        }

        this.leaderOwned = true;
        this.loadQueueFromStorage();
        this.resume();
        void this.flushQueue();
    }

    private handleLeaderReleased(): void {
        if (this.running) {
            this.pause('checkpoint', false);
        }

        this.leaderOwned = false;
        this.clearRetryTimer();
    }

    private resume(): void {
        if (
            !this.started ||
            !this.leaderOwned ||
            !this.isVisible() ||
            this.running
        ) {
            return;
        }

        this.running = true;
        this.lastTickMono = this.monoNow();
        const wall = this.wallNow();
        this.currentLocalDate = localDateString(wall);
        this.windowStartWallMs ??= wall;

        this.tickTimer = setInterval(() => this.tick(), TICK_INTERVAL_MS);
        this.checkpointTimer = setInterval(
            () => this.checkpoint(),
            CHECKPOINT_INTERVAL_MS,
        );

        this.emitState();
    }

    private pause(reason: ScreenTimeChunkReason, sendBeacon: boolean): void {
        this.accumulate();
        this.finalizeSegment(reason);

        this.running = false;
        this.lastTickMono = null;
        this.windowStartWallMs = null;

        if (this.tickTimer !== null) {
            clearInterval(this.tickTimer);
            this.tickTimer = null;
        }

        if (this.checkpointTimer !== null) {
            clearInterval(this.checkpointTimer);
            this.checkpointTimer = null;
        }

        this.clearRetryTimer();

        if (sendBeacon) {
            this.sendBeaconQueue();
        } else if (this.started && this.leaderOwned) {
            void this.flushQueue();
        }

        this.emitState();
    }

    private accumulate(): void {
        if (this.lastTickMono === null) {
            return;
        }

        const now = this.monoNow();
        const delta = Math.max(0, now - this.lastTickMono);
        this.lastTickMono = now;

        if (delta <= 0) {
            return;
        }

        this.pendingActiveMs += delta;
        this.sessionActiveMs += delta;
    }

    private tick(): void {
        if (!this.started || !this.running) {
            return;
        }

        this.accumulate();
        const wall = this.wallNow();
        const nextDate = localDateString(wall);

        if (nextDate !== this.currentLocalDate) {
            this.finalizeSegment('midnight');
            this.currentLocalDate = nextDate;
            this.windowStartWallMs = wall;
            void this.flushQueue();
        }

        this.emitState();
    }

    private checkpoint(): void {
        if (!this.started || !this.running) {
            return;
        }

        this.accumulate();
        this.finalizeSegment('checkpoint');
        this.emitState();
        void this.flushQueue();
    }

    private finalizeSegment(reason: ScreenTimeChunkReason): boolean {
        const totalSeconds = Math.floor(this.pendingActiveMs / 1000);

        if (totalSeconds < 1) {
            return false;
        }

        const endWall = this.wallNow();
        let startWall = this.windowStartWallMs ?? endWall - totalSeconds * 1000;

        if (startWall > endWall) {
            startWall = endWall - totalSeconds * 1000;
        }

        if (startWall < 0) {
            startWall = 0;
        }

        this.pendingActiveMs -= totalSeconds * 1000;

        if (this.pendingActiveMs < 0) {
            this.pendingActiveMs = 0;
        }

        const span = Math.max(endWall - startWall, totalSeconds * 1000);
        const chunks: StoredChunk[] = [];
        let remaining = totalSeconds;
        let consumed = 0;

        while (remaining > 0) {
            const part = Math.min(remaining, MAX_CHUNK_SECONDS);
            const partStart =
                startWall + Math.round((consumed / totalSeconds) * span);
            const partEnd =
                startWall +
                Math.round(((consumed + part) / totalSeconds) * span);

            chunks.push({
                chunk_uuid: generateUuid(),
                started_at: new Date(partStart).toISOString(),
                ended_at: new Date(Math.max(partStart, partEnd)).toISOString(),
                duration_seconds: part,
                timezone: this.timezone,
                reason,
            });

            consumed += part;
            remaining -= part;
        }

        this.enqueueChunks(chunks);
        this.windowStartWallMs = endWall;

        return true;
    }

    private emitState(): void {
        const next: ScreenTimeTrackerState = {
            activeSeconds: Math.floor(this.sessionActiveMs / 1000),
            isRunning: this.running,
        };

        if (
            this.lastEmitted !== null &&
            next.activeSeconds === this.lastEmitted.activeSeconds &&
            next.isRunning === this.lastEmitted.isRunning
        ) {
            return;
        }

        this.lastEmitted = next;
        this.onStateChange?.({ ...next });
    }

    private queueStorageKey(): string {
        return `${QUEUE_STORAGE_PREFIX}:${this.userId}`;
    }

    private loadQueueFromStorage(): void {
        if (!this.storage) {
            return;
        }

        try {
            const raw = this.storage.getItem(this.queueStorageKey());

            if (!raw) {
                return;
            }

            const parsed = JSON.parse(raw) as unknown;

            if (!Array.isArray(parsed)) {
                return;
            }

            this.queue = parsed
                .filter(isValidStoredChunk)
                .slice(-MAX_QUEUE_LENGTH);
        } catch {
            // Ignore corrupt local queue data.
        }
    }

    private persistQueue(): void {
        if (!this.storage) {
            return;
        }

        try {
            if (this.queue.length === 0) {
                this.storage.removeItem(this.queueStorageKey());
            } else {
                this.storage.setItem(
                    this.queueStorageKey(),
                    JSON.stringify(this.queue),
                );
            }
        } catch {
            // Storage quota/private mode failures keep the in-memory queue.
        }
    }

    private enqueueChunks(chunks: StoredChunk[]): void {
        if (chunks.length === 0) {
            return;
        }

        const existing = new Set(this.queue.map((chunk) => chunk.chunk_uuid));

        for (const chunk of chunks) {
            if (!existing.has(chunk.chunk_uuid)) {
                this.queue.push(chunk);
                existing.add(chunk.chunk_uuid);
            }
        }

        if (this.queue.length > MAX_QUEUE_LENGTH) {
            this.queue = this.queue.slice(-MAX_QUEUE_LENGTH);
        }

        this.persistQueue();
    }

    private csrfToken(): string {
        if (this.csrfTokenProvider) {
            const token = this.csrfTokenProvider();

            if (token) {
                return token;
            }
        }

        const meta = this.documentRef?.querySelector('meta[name="csrf-token"]');

        if (meta) {
            const content = meta.getAttribute('content');

            if (content) {
                return content;
            }
        }

        return readCookie('XSRF-TOKEN');
    }

    private async flushQueue(): Promise<void> {
        if (!this.started || this.flushing || this.queue.length === 0) {
            return;
        }

        if (!this.fetchImpl) {
            return;
        }

        this.flushing = true;
        this.clearRetryTimer();

        try {
            while (this.queue.length > 0 && this.started) {
                const chunk = this.queue[0];
                const acknowledged = await this.sendChunkWithFetch(chunk);

                if (!acknowledged) {
                    if (this.started && this.isVisible()) {
                        this.scheduleRetry();
                    }
                    break;
                }

                this.queue = this.queue.filter(
                    (item) => item.chunk_uuid !== chunk.chunk_uuid,
                );
                this.persistQueue();
                this.retryDelayMs = RETRY_BASE_MS;
            }
        } finally {
            this.flushing = false;
        }
    }

    private async sendChunkWithFetch(chunk: StoredChunk): Promise<boolean> {
        if (!this.fetchImpl) {
            return false;
        }

        const token = this.csrfToken();

        try {
            const response = await this.fetchImpl(this.endpoint, {
                method: 'POST',
                credentials: 'same-origin',
                keepalive: true,
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRF-TOKEN': token,
                },
                body: JSON.stringify({
                    ...chunk,
                    _token: token,
                }),
            });

            if (!response.ok) {
                return false;
            }

            let payload: unknown = null;

            try {
                payload = await response.json();
            } catch {
                return false;
            }

            if (!payload || typeof payload !== 'object') {
                return false;
            }

            const data = payload as {
                ok?: unknown;
                chunk?: { chunk_uuid?: unknown };
            };

            if (data.ok !== true) {
                return false;
            }

            if (
                data.chunk &&
                typeof data.chunk.chunk_uuid === 'string' &&
                data.chunk.chunk_uuid !== chunk.chunk_uuid
            ) {
                return false;
            }

            return true;
        } catch {
            return false;
        }
    }

    private sendBeaconQueue(): void {
        if (!this.sendBeaconImpl || this.queue.length === 0) {
            return;
        }

        const token = this.csrfToken();
        const chunks = this.queue.slice(-MAX_BEACON_CHUNKS);

        for (const chunk of chunks) {
            const payload = JSON.stringify({ ...chunk, _token: token });

            try {
                if (typeof Blob !== 'undefined') {
                    const body = new Blob([payload], {
                        type: 'application/json',
                    });
                    this.sendBeaconImpl(this.endpoint, body);
                } else {
                    this.sendBeaconImpl(this.endpoint, payload);
                }
            } catch {
                // Best-effort only; the chunk remains queued for retry.
            }
        }
    }

    private scheduleRetry(): void {
        if (this.retryTimer !== null) {
            return;
        }

        const delay = this.retryDelayMs;
        this.retryDelayMs = Math.min(RETRY_MAX_MS, this.retryDelayMs * 2);

        this.retryTimer = setTimeout(() => {
            this.retryTimer = null;

            if (this.started && this.isVisible()) {
                void this.flushQueue();
            }
        }, delay);
    }

    private clearRetryTimer(): void {
        if (this.retryTimer !== null) {
            clearTimeout(this.retryTimer);
            this.retryTimer = null;
        }
    }
}
