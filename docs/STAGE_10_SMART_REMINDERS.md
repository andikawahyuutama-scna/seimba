# SEIMBA Stage 10 — Smart Mood & Task Reminder Engine

Stage 10 evolves the existing deterministic reminder pipeline so reminders
support digital wellbeing instead of adding notification pressure. Evaluation is
rule-based, uses no AI calls, keeps existing Stage 0–9 behavior, and delivers
through the existing database notification and generic Web Push channels.

## 1. Architecture

The engine reuses the existing service rather than creating a duplicate:

| Component                                                                           | Role                                                                                                                              |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `app/Services/ReminderService.php`                                                  | Deterministic candidate collection, ranking, quiet-hours/frequency checks, claim-before-send, and dry-run evaluation.             |
| `app/Services/PreferenceService.php`                                                | Merges stored preferences with safe defaults, including the new quiet-hours and daily-limit keys.                                 |
| `app/Console/Commands/SendSmartReminders.php`                                       | Artisan entry point `seimba:send-reminders` with alias `reminders:evaluate`, optional `--user=`, and `--dry-run`.                 |
| `app/Models/ReminderDelivery.php` + `reminder_deliveries` migration                 | Durable per-user delivery claim with a database unique constraint on `(user_id, deduplication_key)`.                              |
| `app/Services/NotificationService.php` + `app/Notifications/SeimbaNotification.php` | Existing database notification creation, `sendOnce` cooldown dedupe, safe internal action URLs, and Notification Center payloads. |
| `app/Notifications/Channels/WebPushChannel.php` + `app/Services/WebPushService.php` | Existing generic lock-screen push delivery, VAPID gating, subscription state, and push-failure isolation.                         |
| `config/reminders.php`                                                              | Priority scores, task-priority bonuses, per-run cap, and default quiet-hours/daily-limit values.                                  |

`ReminderService::sendDueFor(User, ?CarbonInterface)` remains the backwards-
compatible entry point and returns the delivered dedupe keys. The structured
`evaluateFor(User, ?CarbonInterface, bool $dryRun)` method returns
`enabled`, `timezone`, `localDate`, `localTime`, `quietHours`, `sent`,
`selected`, and `skipped` summaries for commands, dry runs, and tests.

No schema change is required to `user_preferences`; new preference keys are
merged over older stored JSON rows with defaults. The only new migration is the
additive `reminder_deliveries` table.

### Assumptions

- The existing `ReminderService` is evolved as the Stage 10 engine instead of
  duplicating it in a second service.
- New quiet hours default to **disabled** so existing users keep their previous
  delivery behavior until they opt in. The default window is `22:00`–`07:00`.
- The default daily reminder limit is `5`, configurable per user from `1` to
  `10`.
- Tasks without a deadline but with an existing `scheduled_start_at` get a
  schedule reminder when that time is within the next 24 hours. No deadline is
  invented and such tasks are never labeled overdue.
- There is no per-task detail route in the existing app. Task and schedule
  reminders link to the existing `/task-planner` list; deleting a task leaves
  the notification as a valid list link.
- Legacy `NotificationService::syncTaskRemindersFor` behavior is preserved for
  compatibility with existing Notification Center tests and features.

## 2. Reminder types and evaluation rules

All candidates are scoped to the evaluated user's own records (`user_id`).
Completed tasks (`status = completed` or `completed_at` set) are excluded.

| Type                             | Existing category key | Condition                                                                                                                                                          | Dedupe key                               | Cooldown                 |
| -------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ------------------------ |
| `check_in` (mood/daily check-in) | `daily_check_in`      | Category enabled; local time is at or after `daily_check_in_time`; no `daily_check_ins` row for the user's local date. Supportive neutral copy, no diagnosis.      | `daily-check-in:{localDate}`             | 20h (once per local day) |
| `upcoming_task`                  | `upcoming_tasks`      | Pending, incomplete task due within the next 24 hours. If `due_at` is absent, a `scheduled_start_at` within the next 24 hours is used without creating a deadline. | `task-upcoming:{taskId}:{localDate}`     | 20h (once per task/day)  |
| `overdue_task`                   | `overdue_tasks`       | Pending, incomplete task with `due_at` before now.                                                                                                                 | `task-overdue:{taskId}:{localDate}`      | 20h (once per task/day)  |
| `screen_time`                    | `screen_time`         | Category enabled; recorded screen time for the user's local date exceeds the daily limit.                                                                          | `screen-time-over-limit:{localDate}`     | 20h                      |
| `work_break`                     | `work_break`          | Category enabled; latest focus/study/work activity ended long enough ago for a break, with no subsequent break/rest activity.                                      | `work-break:{activityId}`                | 6h                       |
| `digital_habit`                  | `digital_habits`      | Category enabled; local hour is 17+; no offline activity on the user's local date.                                                                                 | `digital-habit:{localDate}`              | 20h                      |
| `weekly_insight`                 | `weekly_insight`      | Category enabled; local day is Sunday and hour is 19+; key includes ISO week year to avoid year-boundary collisions.                                               | `weekly-insight:{isoWeekYear}-{isoWeek}` | 7 days                   |

Global gates: both `notifications` and `reminder_enabled` must be true, and any
category explicitly disabled in `reminder_categories` is skipped. Reminder
category defaults for missing keys preserve the existing merge behavior.

### Ranking and pressure control

Each candidate receives a deterministic score from `config/reminders.php`:

1. `overdue_task`: 100
2. `upcoming_task`: 75
3. `check_in`: 50
4. `screen_time`: 45
5. `work_break`: 35
6. `digital_habit`: 25
7. `weekly_insight`: 20

Task priority adds a bonus (`high` +15, `medium` +8, `low` +3). Higher score
wins; ties fall back to deterministic collection order. Only
`config('reminders.max_per_run')` candidates (default `1`) are selected per
evaluation, so unrelated reminders are not delivered simultaneously. Candidates
still blocked by duplicates or the daily limit appear in `evaluateFor()`'s
`skipped` summary with reasons (`duplicate`, `frequency_limit`).

The per-user `daily_reminder_limit` counts claims for the user's local calendar
day, converted safely between the user's timezone and the application timezone.
Remaining candidates wait for a later evaluation; reaching the limit refuses
new sends for that day without deleting anything.

## 3. Timezone and quiet hours

- The user's stored timezone is read from preferences. Corrupt or unknown
  timezone values fall back to the application timezone (or UTC) without
  aborting evaluation for that user.
- "Today", check-in eligibility, weekly insight weekday, screen-time dates,
  digital-habit day boundaries, dedupe date keys, and the daily frequency
  window are all computed in the user's timezone. Stored timestamp columns are
  compared using equivalent application-timezone boundaries, so day boundaries
  and DST transitions work for non-`Asia/Jakarta` users.
- `quiet_hours_enabled` (default `false`), `quiet_hours_start` (default
  `22:00`), and `quiet_hours_end` (default `07:00`) are stored in preferences.
  When active, reminders are suppressed inside the window:
    - overnight ranges such as `22:00`–`07:00` match `time >= 22:00 or time < 07:00`;
    - same-day ranges such as `12:00`–`14:00` match `12:00 <= time < 14:00`;
    - start is inclusive and end is exclusive (a reminder can fire at `07:00`),
      and equal start/end is treated as disabled/no quiet window.
    - Invalid stored times fall back to the default values without crashing.
- Absent quiet-hour preferences are backward-compatible: older rows receive
  disabled quiet hours and default window values via `PreferenceService`.
- Existing `notifications`/`reminder_enabled` settings still disable reminders
  completely; preferences are never overwritten with defaults when saving.

## 4. Deduplication, cooldown, and concurrent scheduler safety

Deduplication is not only in-memory. `reminder_deliveries` stores one row per
claimed reminder event with:

- `id`, `user_id` (foreign key, cascade delete)
- `reminder_type`, `reference_type`, `reference_id`
- `scheduled_for`, `sent_at`
- `deduplication_key`
- timestamps

A database unique constraint on `(user_id, deduplication_key)` prevents
duplicates for the same user while allowing different users to have identical
keys. Indexes support per-user daily and per-type lookups. Before delivery the
engine checks both existing delivery records and recent database notifications
within the candidate's cooldown window. It inserts the delivery claim first;
if a concurrent run wins the unique constraint, that candidate is skipped as a
duplicate. If notification creation returns a duplicate or throws, the claim is
deleted so a transient failure does not permanently block the reminder.

Consequences:

- Re-running the scheduler or Artisan command does not duplicate the same
  reminder.
- Two concurrent scheduler runs are safe because the unique claim is enforced
  by the database.
- Cooldown/dedupe is per event/type: a mood reminder does not block a task
  reminder, and daily checks reset only when the event key changes on a new
  local date/week.
- Dedupe keys are internal data stored in notification payloads and delivery
  rows; Notification Center/API payload transformation never exposes them to
  the user.
- The engine still defensively checks `notifications.recentlySent` for
  compatibility with pre-existing notification rows.

## 5. Notification and Web Push delivery

Delivery reuses the existing pipeline:

1. `NotificationService::sendOnce` checks the cooldown, creates a
   `SeimbaNotification`, and stores a database notification through the
   `database` channel.
2. `SeimbaNotification::via()` also sends through `webpush`, which resolves
   `WebPushChannel` and `WebPushService`.
3. `WebPushService` only sends when VAPID configuration is present, reminder
   prefs are enabled, and the user has stored subscriptions. Payloads are
   intentionally generic (`SEIMBA` / "Ada pengingat baru di SEIMBA...") and do
   not include mood check-in details or task titles/descriptions.
4. Push failures are logged and counted without correcting or erasing the
   database notification. Expired subscriptions are removed after a 410, and
   subscriptions failing past the configured limit are cleaned up.
5. Missing VAPID config creates the in-app notification and makes no external
   HTTP request.
6. Existing notification categories, icons, labels, and preference-gated
   behavior are preserved.

## 6. Deep links

Reminder action URLs are fixed, same-origin, root-relative internal paths:

- Mood/daily check-in reminder → `/mood-energy`
- Task upcoming/overdue/schedule reminder → `/task-planner`
- Screen time → `/screen-time`
- Work break → `/task-planner`
- Digital habit → `/digital-detox`
- Weekly insight → `/personal-insight`

`NotificationService` and `WebPushService` only accept paths beginning with a
single `/`; absolute URLs, protocol-relative URLs, backslashes, control
characters, and non-path schemes are rejected or replaced with safe internal
defaults. Existing task/schedule resources that no longer exist still open the
task planner list, and no cross-user lookup is performed. The PWA service
worker's existing notification-click behavior is unchanged.

## 7. Scheduler and Artisan commands

The existing command now exposes the Stage 10 name and dry run:

```bash
# Evaluate/send due reminders (existing name kept for compatibility)
php artisan seimba:send-reminders --user=123

# Equivalent Stage 10 entry point
php artisan reminders:evaluate

# Preview without creating notifications or reminder_deliveries rows
php artisan reminders:evaluate --dry-run
php artisan reminders:evaluate --user=123 --dry-run
```

`--dry-run` runs the same reads, ranking, quiet-hours, dedupe, and frequency
logic but writes nothing: no notifications and no delivery records. It prints
how many reminders would be sent. Per-user failures are isolated, logged with
only safe identifiers (user id and exception class), and do not stop the rest of
the batch. Users are processed in `chunkById(100)` batches.

The scheduler in `routes/console.php` runs the command every 15 minutes with
`withoutOverlapping()` and `onOneServer()`. In production ensure exactly one of
these is active:

```cron
* * * * * cd /var/www/seimba/current && php artisan schedule:run >> /var/log/seimba-scheduler.log 2>&1
```

or a supervised long-running `php artisan schedule:work`. Without an active
scheduler, reminders are not created automatically. Enabled `daily_reminder_limit`
and `max_per_run` further cap notification pressure.

## 8. Profile preferences UI

The existing profile page (`resources/js/pages/profile.tsx`) is extended in
place, not replaced:

- `ProfileRemindersCard` continues to control per-type reminders, including
  mood/check-in and task upcoming/overdue categories.
- `ProfilePreferencesCard` now also includes:
    - enable/disable smart reminders and notifications (existing);
    - timezone (existing);
    - check-in hour (existing preferred mood reminder hour);
    - quiet-hours enabled toggle with start/end time inputs (disabled when off);
    - daily reminder limit (1–10);
    - existing reminder category toggles and validation conventions.
- `UpdatePreferencesRequest` validates `quiet_hours_enabled`,
  `quiet_hours_start`/`quiet_hours_end` as `H:i`, and `daily_reminder_limit`
  between 1 and 10, with Indonesian error messages consistent with existing
  fields. All updates are scoped to the authenticated user and preserve stored
  values via merge.
- Existing responsive profile styles are reused; no unsupported controls are
  added.

## 9. Environment requirements

No new environment variables are required for Stage 10. Existing requirements
for delivery remain:

- `APP_TIMEZONE` (or default) only provides the fallback app timezone; each
  user's timezone comes from preferences.
- Web Push needs existing VAPID configuration:
  `WEBPUSH_PUBLIC_KEY`, `WEBPUSH_PRIVATE_KEY`, `WEBPUSH_SUBJECT` (see
  `config/services.php` / `docs/ENVIRONMENT_VARIABLES.md`). Without these keys
  reminders remain in-app database notifications and no external push is sent.
- A database supporting Laravel migrations (PostgreSQL production; SQLite
  `:memory:` for the test suite) and an active Laravel scheduler.
- `.env` and production credentials are not modified by this stage.

## 10. Test coverage and validation

Focused coverage includes:

- `tests/Feature/SmartReminderTest.php` (existing baseline preserved):
  disabled notifications/reminders, task upcoming/overdue, completed tasks,
  check-in timing/suppression, work break, screen time, digital habit, weekly
  insight, corrupt timezone fallback, scheduler command batching/failure
  isolation, preference gating.
- `tests/Feature/SmartReminderStage10Test.php` (new): disabled mood category,
  schedule-only task reminder without invented deadlines, past schedule not
  treated as overdue, incomplete/complete filtering, per-run max selection and
  priority ranking, cross-user task isolation, daily frequency limit and next-
  day reset, overnight and same-day quiet hours (inclusive/exclusive), corrupt
  quiet-hour fallback, local timezone date/time across zones, local-date
  check-in suppression, DST transition handling, local-timezone quiet hours,
  independent per-type dedupe/cooldown, existing delivery claim blocking,
  database unique constraint across users, dry-run zero writes, command alias
  and repeat-run dedupe, generic push payload privacy, push failure preserving
  database notification, missing VAPID producing no external request, internal
  links/no dedupe exposure and task deletion tolerance, unsafe action URL
  rejection, and quiet-hours preference validation/persistence.
- `tests/Feature/PreferenceTest.php`, `NotificationCenterTest.php`,
  `WebPushDeliveryTest.php`, and other Stage 0–9 suites remain green.

Validation commands run for this stage:

```bash
php artisan test
vendor/bin/pint --test
vendor/bin/phpstan analyse
npm run types:check
npm run build
git diff --check
```

Test results for the final Stage 10 run:

- Focused reminder/notification/preferences suite: **72 tests, 413 assertions
  passed**.
- Full `php artisan test`: **248 tests, 1684 assertions passed**.
- `vendor/bin/pint --test`: passed.
- `vendor/bin/phpstan analyse`: passed, 0 errors.
- `npm run types:check`: passed.
- `npm run build`: passed (existing large-chunk build warning only).
- `git diff --check`: clean.

PostgreSQL compatibility was verified against the local PostgreSQL connection
inside a rolled-back transaction: the `reminder_deliveries` schema and unique
`(user_id, deduplication_key)` constraint rejected a duplicate insert, the
portable task query with `COALESCE(due_at, scheduled_start_at)` prepared and
explained successfully, and no schema objects were left behind. SQLite
`:memory:` runs the full test suite.

## 11. Known limitations

- Only one reminder per evaluation by default (`max_per_run = 1`); other
  eligible candidates wait for later runs or next local day/event. This is
  intentional to avoid notification pressure.
- Quiet hours shift delivery to the next eligible evaluation after the window;
  they do not queue a reminder for the exact end minute.
- Task reminders exist for deadline (`due_at`) and existing
  `scheduled_start_at` schedules. There is no separate calendar/recurrence
  system, and tasks with neither field are not reminded.
- No task detail route exists; task/schedule deep links go to `/task-planner`
  even if the task was deleted.
- Push delivery depends on an active scheduler, configured VAPID keys, and a
  browser subscription. Dedicated Web Push failure behavior relies on the
  existing Stage 9 implementation; no new live push service was added.
- `NotificationService::syncTaskRemindersFor` remains for legacy Notification
  Center compatibility and can create on-demand task notifications alongside
  scheduled smart reminders.
