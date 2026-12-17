# SEIMBA Deployment Guide

This document describes a safe, repeatable production deployment for SEIMBA.
It does **not** authorize a production deployment by itself. Deploy only after
the checklist in [`PRODUCTION_CHECKLIST.md`](PRODUCTION_CHECKLIST.md) is complete
and the release has been approved.

## 1. Supported stack

| Component        | Requirement                                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| PHP              | 8.4.1 or newer, with `pdo_pgsql`, `openssl`, `mbstring`, `tokenizer`, `xml`, `ctype`, `fileinfo`, and `curl` |
| Composer         | 2.x                                                                                                          |
| Database         | PostgreSQL 14+ (migrations verified against PostgreSQL 18.7)                                                 |
| Node.js          | 22.18+ (22.x), 24.11+ (24.x), or 26+, for frontend assets (Vite 8 / vite-plus); the Docker image uses 24     |
| Web server       | Nginx or Apache with PHP-FPM; document root must be `public/`                                                |
| Cache / sessions | Database store (`cache`, `cache_locks`, `sessions` tables)                                                   |
| Scheduler        | One cron entry or a long-running scheduler service                                                           |
| Queue            | Not required today; see section 7 before introducing queued jobs                                             |
| TLS              | HTTPS required in production                                                                                 |

The application timezone is fixed to `Asia/Jakarta` in `config/app.php`.
Keep it stable between releases; changing it shifts date-based reporting and
reminder windows.

## 2. Infrastructure requirements

- A PostgreSQL database and a least-privilege application role.
- A web server virtual host whose document root points to `public/`.
- PHP-FPM (or equivalent) running as a dedicated service user.
- Writable `storage/` and `bootstrap/cache/` directories for the service user.
- A writable log destination. Prefer `LOG_CHANNEL=daily` or container stderr.
- A scheduler entry (cron or systemd timer).
- A mail transport for verification and password-reset emails.
- An AI provider key only if the AI assistant is enabled for production.
- A reverse proxy/CDN if TLS is terminated outside PHP-FPM.

Do not place `.env`, `storage/`, `vendor/`, or `node_modules/` inside the public
document root.

## 3. Release layout

Use immutable release directories plus a `current` symlink:

```text
/var/www/seimba/
  releases/20261212-120000/
  shared/.env
  current -> releases/20261212-120000
```

Keep the previous release available until the new release has passed smoke
tests. The database is shared and must be backed up before every release that
contains migrations.

## 4. First deployment

Run these commands from the release directory as the deployment user. Replace
paths and hostnames with the real environment values.

```bash
composer install --no-dev --optimize-autoloader --no-interaction
cp .env.example .env
php artisan key:generate
```

Edit `.env` with production values. At minimum:

```dotenv
APP_NAME=SEIMBA
APP_ENV=production
APP_DEBUG=false
APP_URL=https://seimba.example.com

DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=seimba
DB_USERNAME=seimba
DB_PASSWORD=<from-secret-manager>
DB_SSLMODE=prefer

SESSION_DRIVER=database
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax

CACHE_STORE=database
QUEUE_CONNECTION=database

MAIL_MAILER=smtp
MAIL_HOST=<smtp-host>
MAIL_PORT=587
MAIL_USERNAME=<smtp-user>
MAIL_PASSWORD=<from-secret-manager>
MAIL_FROM_ADDRESS=noreply@seimba.example.com
MAIL_FROM_NAME=SEIMBA

LOG_CHANNEL=daily
LOG_LEVEL=warning

AI_PROVIDER=openai
AI_API_KEY=<from-secret-manager>
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini

# Google Gemini (OpenAI-compatible endpoint)
# AI_PROVIDER=gemini
# AI_API_KEY=<gemini-api-key-from-secret-manager>
# AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
# AI_MODEL=<approved-gemini-model>

# Optional Web Push (PWA). Generate once with:
#   php artisan seimba:generate-vapid-keys
VAPID_PUBLIC_KEY=<public-key>
VAPID_PRIVATE_KEY=<private-key-from-secret-manager>
VAPID_SUBJECT=mailto:admin@seimba.example.com
```

Never commit `.env`. Set file permissions so only the deployment and PHP-FPM
users can read it (for example `640`).

Then create the schema and build assets:

```bash
php artisan migrate --force --no-interaction
npm ci
npm run build
php artisan optimize
```

`php artisan optimize` caches configuration, routes, views, and events. If any
of those caches were built with different environment values, clear them first
with `php artisan optimize:clear`.

Set up the scheduler (section 6) and verify the mail and AI configuration before
declaring the deployment complete.

### Seed the default Digital Detox Quest catalog

Migrations create the `challenges` tables but do not insert the official
catalog. On a new database, or on an existing production database that has no
challenge rows, seed only the specific catalog seeder after taking a backup and
verifying the database:

```bash
php artisan db:seed --class=ChallengeSeeder --force --no-interaction
```

The seeder is idempotent: it upserts the six official challenges by title,
keeps existing challenge IDs, reactivates them, sets `starts_at`/`ends_at` to
`NULL`, and does not delete challenges or modify `user_challenges` progress.
Do not run `DatabaseSeeder` in production (it returns early outside
local/testing), and do not add automatic seeding to container startup. Verify
the catalog with a read-only query:

```sql
SELECT count(*) AS total,
       count(*) FILTER (WHERE is_active) AS active,
       count(*) FILTER (WHERE starts_at IS NOT NULL OR ends_at IS NOT NULL) AS scheduled
FROM challenges;
```

Expected result after remediation: `total = 6`, `active = 6`, `scheduled = 0`.

### Profile photo storage

Profile photos are written to the disk selected by `PROFILE_PHOTO_DISK`
(default: the `profile_photos` local disk under `storage/app/profile-photos`).
The relative path is stored in `users.avatar_path` and images are served through
the `/profile/photo/{user}` route, so no `storage:link`, public bucket, or ACL is
required.

For production on Render + Supabase, use the free Supabase Storage bucket via
S3 compatibility. Create a **private** bucket and copy the endpoint, region,
bucket name, and credentials from **Supabase Dashboard → Storage → S3
Configuration**. Set these only as environment variables in Render:

```dotenv
PROFILE_PHOTO_DISK=s3
AWS_ACCESS_KEY_ID=<secret>
AWS_SECRET_ACCESS_KEY=<secret>
AWS_DEFAULT_REGION=<region-from-supabase-s3-page>
AWS_BUCKET=<private-bucket-name>
AWS_ENDPOINT=<endpoint-from-supabase-s3-page>
AWS_USE_PATH_STYLE_ENDPOINT=true
```

Do not commit real credentials, do not make the bucket public, and do not
configure a public ACL. The endpoint and region must match the values shown on
Supabase's S3 Configuration page. See `docs/DOCKER_RENDER.md` for the detailed
step-by-step setup.

A container-local filesystem is ephemeral on Render: uploads disappear after a
redeploy or instance replacement even though the database still holds the old
path. If using a local disk instead of S3, mount a Render persistent disk
(requires a paid instance and is billed per GB) and set:

```dotenv
PROFILE_PHOTO_DISK=profile_photos
PROFILE_PHOTO_ROOT=/var/data/seimba-profile-photos
```

No paid storage is enabled automatically.

Run `php artisan migrate --force --no-interaction` once for the new
`users.avatar_path` column before using profile photo uploads. The migration is
additive and does not alter existing user rows.

## 5. Subsequent deployments

1. Take a database backup.
2. Put the application into maintenance mode only if the release cannot run
   concurrently with the old code:
   `php artisan down --retry=60`.
3. Deploy the new release directory.
4. Install PHP dependencies:
   `composer install --no-dev --optimize-autoloader --no-interaction`.
5. Build frontend assets: `npm ci && npm run build`.
6. Run pending migrations: `php artisan migrate --force --no-interaction`.
7. Rebuild caches: `php artisan optimize:clear && php artisan optimize`.
8. Point the `current` symlink at the new release.
9. Restart PHP-FPM and any queue workers (`php artisan queue:restart`).
10. Bring the application back: `php artisan up`.
11. Run the smoke tests in section 10.
12. Keep the previous release until the new release is stable.

Do not run `migrate:fresh`, `db:wipe`, or any command that deletes production
data. Migrations in this project are additive or index/constraint changes; apply
them forward.

## 6. Scheduler

SEIMBA sends smart reminders every 15 minutes:

```text
*/15 * * * * php artisan seimba:send-reminders
```

The scheduler must be running for reminders to be delivered. Use one of:

```bash
# Option A: cron (recommended for most servers)
* * * * * cd /var/www/seimba/current && php artisan schedule:run >> /var/log/seimba-scheduler.log 2>&1
```

```bash
# Option B: a supervised long-running process
php artisan schedule:work
```

The scheduled command uses `withoutOverlapping()` and `onOneServer()`. Both rely
on the configured cache store. Keep `CACHE_STORE=database` (or a shared Redis
store) and ensure the `cache` and `cache_locks` tables exist. A per-server file
cache will break the single-server lock guarantee.

Verify the schedule after deployment:

```bash
php artisan schedule:list
```

The environment used for this audit did not have production cron configured, so
actual periodic execution must be verified on the target host. Do not describe
reminders as active until the cron entry or scheduler service is confirmed.

### 6.1 Web Push (PWA)

The PWA manifest, service worker, and push settings card are additive. They do
not change the existing notification center or reminder rules.

1. Generate a VAPID key pair once:

    ```bash
    php artisan seimba:generate-vapid-keys
    ```

2. Store the output only in the host environment or secret manager:

    ```dotenv
    VAPID_PUBLIC_KEY=<public-key>
    VAPID_PRIVATE_KEY=<private-key>
    VAPID_SUBJECT=mailto:admin@example.com
    ```

3. Keep `APP_URL` on the exact HTTPS origin. Web Push does not work on plain
   HTTP outside local development.
4. Run `php artisan optimize:clear && php artisan optimize` after changing the
   environment.
5. Verify `GET /push/subscriptions` returns `enabled: true` and the public key
   for a signed-in user. It never returns the private key.
6. Sign in, open **Profil Saya**, and use the **Notifikasi push** card to enable
   the current browser.

The service worker caches only public build assets and icons. It never caches
authenticated HTML, Inertia responses, JSON endpoints, or private pages.
Notification clicks are restricted to same-origin paths.

Push delivery is synchronous and bounded by `VAPID_TIMEOUT_SECONDS`. A slow or
failing push service does not roll back the in-app database notification. Expired
browser endpoints (HTTP 404/410) are removed automatically, and repeatedly
failing subscriptions are removed after `VAPID_MAX_FAILURES`.

`minishlink/web-push` works without GMP or BCMath but runs a pure-PHP calculator.
Install `ext-gmp` or `ext-bcmath` when available to reduce push latency.

Logging out deletes the user's push subscriptions. This is intentional: on a
shared browser, the next account must opt in again before receiving reminders.
Users can disconnect the current browser from the push card at any time.

See [`PWA.md`](PWA.md) for manual browser testing, supported browsers, and
key-rotation limitations.

Push delivery still depends on the scheduler. If the host does not run cron or
`schedule:work`, in-app notifications are created only when the user opens the
app and no proactive push is delivered.

## 7. Queue workers

There are currently no queued jobs in the application. Email verification,
password reset, reminders, notifications, AI calls, and data exports run
synchronously. A queue worker is therefore **not required for the current
release**.

If queued jobs are introduced later:

- Keep `QUEUE_CONNECTION=database` or move to Redis/SQS.
- Ensure `jobs`, `job_batches`, and `failed_jobs` tables exist.
- Run a supervised worker:

    ```bash
    php artisan queue:work --sleep=3 --tries=3 --timeout=90
    ```

- Restart workers after every deployment: `php artisan queue:restart`.
- Monitor failed jobs with `php artisan queue:failed`.
- Set `DB_QUEUE_RETRY_AFTER` higher than the worker timeout.

## 8. Cache and optimization

```bash
php artisan optimize:clear
php artisan optimize
```

This caches configuration, routes, views, and events. Rebuild caches after every
environment change. The route set is compatible with `route:cache`; this was
verified during the audit.

Do not cache configuration while editing `.env`; run `optimize:clear` first and
`optimize` again after the final values are in place.

## 9. Safe migration and rollback procedure

### Before migrating

1. Take a PostgreSQL backup.
2. Review pending migrations with `php artisan migrate:status`.
3. For releases that add unique indexes, check for duplicates first. Examples:

    ```sql
    SELECT user_id, recorded_date, count(*)
    FROM screen_time_entries
    GROUP BY user_id, recorded_date
    HAVING count(*) > 1;

    SELECT user_id, source_type, source_id, transaction_type, count(*)
    FROM points_transactions
    GROUP BY user_id, source_type, source_id, transaction_type
    HAVING count(*) > 1;

    SELECT user_id, check_in_date, count(*)
    FROM daily_check_ins
    GROUP BY user_id, check_in_date
    HAVING count(*) > 1;
    ```

    Resolve duplicates deliberately before applying the migration. Do not delete
    user data to make a migration pass.

### Apply

```bash
php artisan migrate --force --no-interaction
```

If a migration fails, stop. Do not run `migrate:fresh` or attempt to force the
schema into place. Capture the error and restore from backup only if the
database is in an inconsistent state.

### Rollback

Keep the previous release directory and a database backup. For additive
migrations, rolling back application code is usually enough; the old code can
run against the newer schema. Do not run `migrate:rollback` blindly, because
some `down()` methods drop columns or indexes and can destroy data created after
the migration.

If a destructive migration must be reversed, restore the pre-deployment backup
or roll forward with a corrective migration. Never restore a backup over
production without confirming the data-loss window and obtaining approval.

## 10. Post-deployment smoke tests

Run these against the deployed HTTPS origin:

- [ ] `GET /up` returns HTTP 200.
- [ ] Login page loads over HTTPS; session cookie is `Secure` and `HttpOnly`.
- [ ] Registration works and a verification email is delivered.
- [ ] Password reset email is delivered and the reset link works.
- [ ] Dashboard loads with real database data.
- [ ] Create, edit, complete, and delete a task.
- [ ] Submit a daily check-in.
- [ ] Add and edit a screen-time entry.
- [ ] Digital Detox shows the six active default challenges (seed with
      `php artisan db:seed --class=ChallengeSeeder --force` if empty) and
      starting a challenge / recording progress persists after refresh.
- [ ] Care for the garden and purchase an item.
- [ ] Open personal insight and weekly report pages.
- [ ] AI assistant works with consent, and returns a safe fallback with consent
      denied or a missing provider key.
- [ ] Notification center loads, marks items read, and deletes an item.
- [ ] Privacy center updates consent and exports the authenticated user's data.
- [ ] Upload a profile photo, refresh, log out/in, and open the profile from
      another device; the photo persists if a persistent disk/object storage is
      configured.
- [ ] Profile update and account deletion confirmation behave correctly.
- [ ] Application log has no new errors, warnings about missing configuration,
      or exposed secrets.
- [ ] Scheduler log shows the reminder command running; run
      `php artisan schedule:list` and confirm the next due time.
- [ ] If a queue worker is present, it is running and `php artisan queue:failed`
      is empty.

## 11. Mail and AI readiness

### Mail

Production must not use `MAIL_MAILER=log` or `array`. Configure SMTP, SES,
Postmark, or Resend, and verify the sender domain (SPF/DKIM/DMARC). Test both
email verification and password reset after deployment.

### AI

- The API key is server-side only. Never expose it through Inertia props,
  `VITE_*` variables, logs, or API responses.
- OpenAI and Google Gemini are supported through the OpenAI-compatible Chat
  Completions contract. For Gemini set `AI_PROVIDER=gemini`,
  `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/`, and
  an approved `AI_MODEL`. Keep `AI_API_KEY` in the secret manager only.
- `AI_BASE_URL` may be a base URL or a full `/chat/completions` endpoint;
  trailing slashes are normalized and the path suffix is never duplicated.
- `AI_TIMEOUT_SECONDS` and `AI_RETRIES` bound provider latency and retries.
- A missing key returns a safe fallback (`not_configured`) without calling the
  provider.
- Provider errors, empty responses, and exceptions also return safe fallbacks.
- Personal data is included only for categories the user has consented to.
  Consent is default-deny.
- The AI assistant does not execute tools or mutate user data.

## 12. Security notes

- Keep `APP_DEBUG=false` in production.
- Serve only over HTTPS and set `SESSION_SECURE_COOKIE=true`.
- Set a strong, unique `APP_KEY` before the first deploy. Do not rotate it
  casually: encrypted sessions, encrypted payloads, and passkey user handles
  depend on it. If rotation is required, plan for re-encryption/session
  invalidation and review `APP_PREVIOUS_KEYS` and passkey impact.
- `PASSKEYS_USER_HANDLE_SECRET` defaults to `APP_KEY`. If you set a dedicated
  value, changing it later invalidates existing passkeys.
- Set `APP_URL` to the exact HTTPS origin. Passkey relying-party configuration
  is derived from it.
- If TLS terminates at a proxy, configure trusted proxies so Laravel generates
  HTTPS URLs and sees the real client IP. Do not trust arbitrary proxies.
- Use a least-privilege PostgreSQL role; do not use a superuser for the app.
- Restrict `.env` permissions and keep secrets in a secret manager.
- Keep rate limits enabled for AI, privacy, notifications, preferences, login,
  and password confirmation.
- Consider adding HSTS and a Content-Security-Policy at the web server or proxy.

## 13. PostgreSQL compatibility notes

The migration set and representative service queries were verified against a
temporary local PostgreSQL 18.7 database during the audit. The verification
covered:

- all migrations, including `jsonb` columns, foreign keys, cascades, unique
  constraints, and indexes;
- `whereDate`/date-range queries, aggregate counts, and reminder queries;
- `orderByRaw` priority ordering (portable `CASE` expression);
- transactional flows for check-ins, screen time, challenges, points, garden,
  recommendations, dashboard, and personal insight.

No PostgreSQL-specific SQL changes were required. Automated tests remain on
SQLite (`:memory:`). Production remains PostgreSQL; do not switch the test
matrix to PostgreSQL without a separate plan for test database isolation.
