# SEIMBA Stage 11 — Web Screen Time Tracker

Stage 11 tracks **active time on the SEIMBA website** for authenticated and
verified users. It is deliberately separate from device/manual Screen Time
records (`screen_time_entries`, `screen_time_app_usages`, and
`screen_time_imports`). Website activity never writes to, overwrites, or
imports into those tables.

The timer starts automatically when a verified user is on a visible SEIMBA
page. It survives Inertia navigation, pauses when the tab is hidden, resumes
when visible, flushes on pagehide/logout/unmount, and keeps only one timer owner
per browser.

## 1. Architecture

| Component                                                  | Role                                                                                                                                                                                                                     |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `resources/js/components/screen-time-tracker-provider.tsx` | Persistent authenticated root provider mounted through `withApp()` in `app.tsx`. Syncs the current Inertia page's `auth.user` and starts/stops the tracker only for verified users.                                      |
| `resources/js/hooks/use-screen-time-tracker.ts`            | Owns one `ScreenTimeTrackerEngine` per user id for the lifetime of the provider. Exposes `ScreenTimeTrackerContext` and `useScreenTimeTrackerState()` to the existing sidebar display.                                   |
| `resources/js/lib/screen-time/screen-time-tracker.ts`      | Core timer engine: `performance.now()` accumulation, visibility/pagehide/pageshow handling, second-accurate chunk creation, midnight split, localStorage pending queue, fetch ACK/retry, and final `sendBeacon` attempt. |
| `resources/js/lib/screen-time/screen-time-tab-leader.ts`   | Single-owner election per browser using Web Locks, with a localStorage lease + BroadcastChannel fallback when Web Locks is unavailable.                                                                                  |
| `resources/js/lib/screen-time/uuid.ts`                     | UUID v4 generator with `crypto.randomUUID()` and safe fallbacks.                                                                                                                                                         |
| `resources/js/components/seimba-sidebar.tsx`               | No longer owns tracking logic or posts beacons. It only renders the existing timer UI (`formatDurationClock`, running/paused state) from `useScreenTimeTrackerState()`.                                                  |
| `app/Http/Requests/StoreScreenTimeActivityRequest.php`     | Strict validation for one activity chunk: UUID, timestamps, integer seconds, cap, timezone, reason, age/future skew, and duration-vs-wall-window check.                                                                  |
| `app/Services/ScreenTimeActivityService.php`               | Server-anchored persistence: derives `recorded_date` and `timezone` from the authenticated user's preference, ignores client `user_id`/date attribution, and inserts idempotently.                                       |
| `app/Models/ScreenTimeActivityChunk.php` + migration       | Eloquent model and additive `screen_time_activity_chunks` table.                                                                                                                                                         |
| `app/Http/Controllers/ScreenTimeController.php`            | `activity()` endpoint returning an explicit ACK, including duplicate status.                                                                                                                                             |
| `config/screen_time.php`                                   | Chunk cap, clock skew, queue age, and duration tolerance settings.                                                                                                                                                       |

No visual layout, sidebar styling, dashboard, Screen Time page, auth flow, or
start/stop control was added or changed. The displayed timer still shows the
current session's active seconds for the signed-in verified user.

### Request lifecycle

1. Initial Inertia page props provide `auth.user`. The provider keeps a local
   user snapshot and subscribes to Inertia `navigate`/`success` events so login,
   logout, verification changes, and normal Inertia visits update tracker state
   without remounting the provider.
2. A verified user (`email_verified_at` non-null) creates one engine keyed by
   `id`. Guests and unverified users never create an engine and never send
   activity. Changing user id tears down the previous engine and starts a new
   one; ordinary Inertia navigation with the same user keeps the same engine so
   time is not double counted.
3. The engine asks `ScreenTimeTabLeader` for ownership. Only the owner
   accumulates time.
4. `performance.now()` measures visible foreground time. A 1-second tick
   updates the sidebar state; a 15-second checkpoint emits a chunk.
5. Every emitted chunk gets a UUID, is appended to the per-user pending queue
   in `localStorage`, and is sent with `fetch` until ACKed.

## 2. Database schema

Additive migration:
`database/migrations/2026_12_16_000000_create_screen_time_activity_chunks_table.php`.

Table `screen_time_activity_chunks`:

| Column                     | Type                     | Notes                                                                  |
| -------------------------- | ------------------------ | ---------------------------------------------------------------------- |
| `id`                       | bigint PK                |                                                                        |
| `user_id`                  | foreign key → `users.id` | Cascade delete; always from `$request->user()`                         |
| `chunk_uuid`               | uuid                     | Client-generated idempotency key                                       |
| `started_at`               | timestamp                | Chunk start in application timezone                                    |
| `ended_at`                 | timestamp                | Chunk end in application timezone                                      |
| `duration_seconds`         | unsigned integer         | Whole seconds, never rounded to minutes                                |
| `timezone`                 | string(64)               | Resolved from user preference at ingest                                |
| `recorded_date`            | date                     | Derived from `started_at` converted to the user's timezone             |
| `reason`                   | string(20)               | `checkpoint`, `hidden`, `pagehide`, `unmount`, `logout`, or `midnight` |
| `created_at`, `updated_at` | timestamps               |                                                                        |

Constraints and indexes:

- Unique `screen_time_activity_user_chunk_unique` on `(user_id, chunk_uuid)`.
  This is the primary idempotency guard, including across concurrent requests.
- Index on `(user_id, recorded_date)` for per-day aggregation.
- Index on `(user_id, started_at)` for chronological queries.

The migration only creates a new table. It does not alter or delete existing
Screen Time tables or data. Display aggregation into minutes belongs in read
queries/UI; stored values remain seconds.

## 3. API

### `POST /screen-time/activity`

- Middleware: session auth, verified user, and named rate limiter
  `screen-time-activity` (120 requests/minute per authenticated user id,
  falling back to IP for unauthenticated requests).
- Request JSON:

```json
{
    "chunk_uuid": "0f3f8d2e-5c4b-4d8e-9c6f-2f1d7a9b3c11",
    "started_at": "2026-12-16T03:00:00.000Z",
    "ended_at": "2026-12-16T03:00:15.000Z",
    "duration_seconds": 15,
    "timezone": "Asia/Jakarta",
    "reason": "checkpoint"
}
```

- Validation:
    - `chunk_uuid`: required valid UUID.
    - `started_at` / `ended_at`: required dates, `ended_at >= started_at`.
    - `duration_seconds`: required strict integer `1..screen_time.max_chunk_seconds`
      (default `300`).
    - `timezone`: required valid PHP timezone identifier (client value is
      validated but server preference remains authoritative for attribution).
    - `reason`: one of `checkpoint`, `hidden`, `pagehide`, `unmount`, `logout`,
      `midnight`.
    - Chunk age cannot exceed `screen_time.max_queue_age_days` (default `30`);
      end time cannot be more than `screen_time.max_clock_skew_seconds` (default
      `300`) in the future; duration cannot exceed the wall span by more than
      `screen_time.clock_tolerance_seconds` (default `60`).
- Success (first insert): HTTP `201`.

```json
{
    "ok": true,
    "duplicate": false,
    "chunk": {
        "chunk_uuid": "0f3f8d2e-5c4b-4d8e-9c6f-2f1d7a9b3c11",
        "started_at": "2026-12-16T10:00:00+07:00",
        "ended_at": "2026-12-16T10:00:15+07:00",
        "duration_seconds": 15,
        "timezone": "Asia/Jakarta",
        "recorded_date": "2026-12-16",
        "reason": "checkpoint"
    }
}
```

- Duplicate `(user_id, chunk_uuid)` delivery: HTTP `200`, `ok: true`,
  `duplicate: true`, and the existing chunk. No duration is added twice.
- Different users may use the same UUID independently; ownership is taken
  from the session, never from the payload.
- Invalid payload: HTTP `422` JSON validation errors. Unauthenticated: `401` JSON
  for the API endpoint. Unverified: `403`. Rate limit exceeded: `429`.
- The legacy `/screen-time/beacon` route was removed so website time can no
  longer mutate `screen_time_entries` or overwrite manual data.

### Idempotency and concurrency

`ScreenTimeActivityService::record()` first checks for an existing row for the
current user. If none exists, it creates the row inside a transaction. If a
concurrent request inserts the same `(user_id, chunk_uuid)` first, the database
unique constraint raises a `QueryException`; the service catches it, re-reads
the existing row, and returns `duplicate: true` instead of adding time again.
A repeated UUID submission always resolves to one stored chunk.

## 4. Checkpoint, ACK, queue, retry, and lifecycle

- **Accumulation:** `performance.now()` deltas only while the document is
  visible and this tab owns the timer. `Date.now()` is used only for wall
  timestamps on emitted chunks, so system clock jumps do not change measured
  duration.
- **Checkpoint:** every 15 seconds the engine finalizes elapsed whole seconds
  into chunk(s), capped at 300 seconds per chunk. Sub-second remainder stays in
  the accumulator for a later chunk. No minute rounding occurs on the client.
- **Queue:** emitted chunks are persisted in `localStorage` under
  `seimba.screen-time.queue.v1:<userId>`. Entries contain only the chunk
  payload fields (`chunk_uuid`, timestamps, seconds, timezone, reason). No
  cookies, session values, CSRF tokens, or secrets are stored in the queue.
- **Delivery:** `fetch` posts JSON with `Accept: application/json`,
  `X-Requested-With`, `X-CSRF-TOKEN` (plus `_token` in the body and
  `credentials: 'same-origin'`). A chunk is removed from the queue only after
  HTTP success with `{ ok: true }` and matching `chunk_uuid` ACK.
- **Retry:** failed delivery keeps the chunk and retries with the same UUID and
  exponential backoff (5s up to 60s), and immediately when the browser comes
  back online. On reload/login, the engine loads the per-user queue and flushes
  it before/alongside new checkpoints. The server's unique constraint makes
  retries safe even if a previous response was lost after insert.
- **Hidden/resume:** `visibilitychange` finalizes a `hidden` chunk and pauses;
  becoming visible requests ownership again and resumes from the next tick.
  Time while hidden is not counted.
- **Unmount/logout/Inertia:** the provider stays mounted across Inertia visits.
  When auth becomes null or the user id changes, the old engine stops, flushes
  its final chunk, sends a best-effort `sendBeacon`, and releases the tab
  leadership. StrictMode mount/cleanup/remount is safe because `start()` is
  idempotent and cleanup removes all listeners, timers, and locks.
- **pagehide/pageshow:** `pagehide` finalizes the current chunk, queues it,
  attempts `navigator.sendBeacon('/screen-time/activity', Blob(JSON))` as the
  final best-effort attempt, and leaves the queue entry in storage because
  `sendBeacon` has no ACK. `pageshow` (including bfcache restore) re-checks
  visibility and requests leadership again. Any unacknowledged chunk is
  recovered and retried on the next load.
- **Midnight:** a date change detected on the 1-second tick finalizes a
  `midnight` chunk and starts a new segment for the new local day. The server
  independently computes `recorded_date` from chunk `started_at` in the user's
  preferred timezone, so queued/offline chunks are attributed to their activity
  date, not the request receipt date.

## 5. Multi-tab coordination

- **Primary path (Web Locks API):** each visible tab requests the exclusive
  lock `seimba-screen-time-tracker` with `ifAvailable: true`. Only the holder
  runs the timer and flush loop. When hidden/pagehide/unmount, it releases the
  lock so another visible tab can take over. Non-owner tabs still render the
  UI but do not count time or send chunks.
- **Fallback (no Web Locks):** a `localStorage` lease
  `seimba:screen-time:leader` with a 5-second expiry, write-then-verify
  handshake, periodic renewal, and a `BroadcastChannel` (`seimba-screen-time-leader`)
  plus `storage` event wakeups. Only the verified lease owner counts time.
- **Shared queue:** all tabs for the same user use the same per-user queue key.
  A new leader loads pending chunks and retries them; duplicate network sends
  are harmless because chunk UUIDs are idempotent on the server.

**Multiple devices/browsers limitation:** coordination is per browser profile
(Web Locks/storage). Opening SEIMBA on a phone and a laptop at the same time
can legitimately count active time on both devices; SEIMBA does not claim to
deduplicate across devices. This is documented as an inherent limitation of
client-side website activity tracking.

## 6. Timezone and date attribution

- `PreferenceService::timezoneFor($user)` (default `Asia/Jakarta`) is the
  authoritative timezone for stored `timezone` and `recorded_date`.
  Invalid stored values fall back to the application timezone or `UTC`.
- Client sends UTC ISO timestamps (`Date.toISOString()`) and a browser timezone
  hint. The server validates the hint format but ignores it for attribution and
  ignores any client-supplied `recorded_date` or `user_id`.
- `recorded_date = started_at` converted to the user's preferred timezone.
  Requests arriving after midnight for activity from the previous day's queue
  are stored on the activity date. Manual Screen Time dates and imports are
  untouched.

## 7. Configuration

`config/screen_time.php` reads optional environment variables:

| Variable                              | Default | Purpose                                 |
| ------------------------------------- | ------- | --------------------------------------- |
| `SCREEN_TIME_MAX_CHUNK_SECONDS`       | `300`   | Maximum accepted chunk duration         |
| `SCREEN_TIME_MAX_CLOCK_SKEW_SECONDS`  | `300`   | Allowed future clock skew               |
| `SCREEN_TIME_MAX_QUEUE_AGE_DAYS`      | `30`    | Maximum age of queued chunks            |
| `SCREEN_TIME_CLOCK_TOLERANCE_SECONDS` | `60`    | Allowed duration vs wall span tolerance |

No new required environment variables or services are introduced.

## 8. Deployment and migrations

This release is additive and works on the project's existing SQLite local and
PostgreSQL/Supabase production targets.

1. Back up production PostgreSQL/Supabase and confirm restore capability.
2. Review `php artisan migrate:status`; only the new
   `2026_12_16_000000_create_screen_time_activity_chunks_table` migration should
   be pending.
3. Deploy the application artifact (including `npm run build` assets).
4. Run `php artisan migrate --force` (never `migrate:fresh` or `db:wipe`).
5. Clear/rebuild config and route caches as appropriate for the host:
   `php artisan optimize:clear` and `php artisan optimize` (or the host's
   equivalent), then restart PHP-FPM/queue workers if used.
6. Confirm the route list contains `POST screen-time/activity` with
   `auth`, `verified`, and throttle middleware, and no `/screen-time/beacon`.

Rollback: `php artisan migrate:rollback --step=1` drops only the new
`screen_time_activity_chunks` table. Existing Screen Time data is unaffected.
If rolling back code while keeping the table, it remains harmless/unused.

### Post-deploy checklist

- [ ] Log in as a verified user; sidebar timer shows running and increments
      each second.
- [ ] Navigate between multiple Inertia pages; timer does not reset or double
      count.
- [ ] Switch tabs/minimize for 30+ seconds; time while hidden is not counted
      and timer resumes on return.
- [ ] Reload/navigate away after a checkpoint; one chunk appears in
      `screen_time_activity_chunks` with `duration_seconds` matching active
      seconds (not rounded to minutes).
- [ ] Simulate offline/500 failure; queue remains in localStorage, then clears
      after reconnect and successful ACK.
- [ ] Open two tabs of the same browser; only one tab accumulates/sends at a
      time, and closing/hiding the owner lets the other visible tab take over.
- [ ] Log out; final chunk is flushed and tracker stops on the login screen.
- [ ] Verify `screen_time_entries`, `screen_time_app_usages`, and
      `screen_time_imports` are unchanged by website activity.
- [ ] Check logs for 419/401/422/429 loops and confirm PHP timezone/user
      preference behavior for non-`Asia/Jakarta` users.

## 9. Verification commands

Run from the repository root:

```bash
php artisan test
composer lint:check
composer types:check
npm run types:check
npm run test:frontend
npm run build
```

Frontend tests use the Vitest runner already available through the installed
`vite-plus` toolchain with a Node-only fake DOM, avoiding heavy browser/jsdom
dependencies. `vitest.config.ts` discovers
`resources/js/**/*.test.ts`. Tests cover auto-start, hidden pause/resume,
second-accurate checkpoints, StrictMode/start idempotency, cleanup,
checkpoint/retry, queue retention/recovery, pagehide beacon without false ACK,
pageshow/bfcache resume, per-user queue isolation, and single owner across
two tabs using Web Locks and the localStorage lease fallback.

Backend tests live in `tests/Feature/ScreenTimeActivityTrackerTest.php` and
cover guest/unverified rejection, verified chunk storage in seconds, `user_id`
spoof protection, duplicate UUID idempotency, cross-user isolation, invalid
durations, date/timezone validation, previous-day attribution, user timezone
preference, rate limiting, unchanged manual/import Screen Time data, database
unique constraint enforcement, service idempotency, and removal of the legacy
beacon route. Existing `ScreenTimeTest` manual/import/analytics coverage remains
green.

## 10. Known limitations

- Counting is best-effort client-side active website time. Ad blockers,
  disabled JavaScript/storage, multiple devices, or browser process kills before
  the final attempt can lose activity smaller than the unflushed segment.
- The displayed sidebar timer shows the current page-session active seconds; it
  resets on full page reload and is not a server-total display. Persisted
  seconds live in `screen_time_activity_chunks` for server-side aggregation.
- `sendBeacon` cannot read an ACK; recovery after a pagehide relies on the
  localStorage queue being retried on the next authenticated load.
- Time precisely across midnight is split on the browser's local date; if the
  browser timezone differs from the user's SEIMBA timezone preference, the
  server's `recorded_date` (start time in the preference timezone) remains the
  authoritative attribution and a chunk spanning the preference-timezone
  midnight is attributed to its start date.
- Cross-tab coordination covers one browser profile only; multiple devices are
  intentionally not deduplicated.
