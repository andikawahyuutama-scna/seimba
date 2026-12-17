# SEIMBA Environment Variables

`.env` is **never committed**. Copy `.env.example` to `.env` on the target host
and fill in real values from a secret manager. The examples below use
placeholders only.

Values marked **secret** must not appear in Git, frontend bundles, logs, or
reports.

## Application

| Variable                 | Required | Default                                                                 | Production guidance                                                                                                                     |
| ------------------------ | -------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_NAME`               | Yes      | `SEIMBA`                                                                | Keep `SEIMBA` unless branding changes.                                                                                                  |
| `APP_ENV`                | Yes      | `production` in `config/app.php`; `local` in `.env.example`             | Set `production` in production.                                                                                                         |
| `APP_KEY`                | Yes      | empty                                                                   | Generate once with `php artisan key:generate`. Secret. Do not rotate casually; encrypted sessions, payloads, and passkeys depend on it. |
| `APP_DEBUG`              | Yes      | `false` in `config/app.php`; `true` in `.env.example`                   | Must be `false` in production.                                                                                                          |
| `APP_URL`                | Yes      | `http://localhost` in config; `http://localhost:8000` in `.env.example` | Exact HTTPS origin, e.g. `https://seimba.example.com`. Passkey relying-party config is derived from this host.                          |
| `APP_LOCALE`             | No       | `en`                                                                    | UI copy is largely Indonesian; change only with a localization plan.                                                                    |
| `APP_FALLBACK_LOCALE`    | No       | `en`                                                                    | Keep unless translations change.                                                                                                        |
| `APP_FAKER_LOCALE`       | No       | `en_US`                                                                 | No production impact.                                                                                                                   |
| `APP_MAINTENANCE_DRIVER` | No       | `file`                                                                  | Use `cache` plus a shared store for multi-server maintenance mode.                                                                      |
| `APP_MAINTENANCE_STORE`  | No       | `database`                                                              | Relevant when maintenance driver is `cache`.                                                                                            |
| `APP_PREVIOUS_KEYS`      | No       | empty                                                                   | Comma-separated old keys during a planned key rotation. Secret.                                                                         |
| `BCRYPT_ROUNDS`          | No       | `12`                                                                    | Keep production cost appropriate for the host.                                                                                          |
| `PHP_CLI_SERVER_WORKERS` | No       | unset                                                                   | Local `artisan serve` only.                                                                                                             |

## Reverse proxy / Render

| Variable          | Required | Default | Production guidance                                                                                                                                 |
| ----------------- | -------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TRUSTED_PROXIES` | Render   | unset   | Set to `*` on Render because the container is only reachable through Render's edge proxy. Comma-separated CIDRs are supported. Leave unset locally. |
| `PORT`            | Render   | `80`    | Injected by Render (default `10000`). The Docker entrypoint makes Apache listen on this port; do not hardcode it in the image.                      |

## Logging and errors

| Variable                   | Required | Default  | Production guidance                                |
| -------------------------- | -------- | -------- | -------------------------------------------------- |
| `LOG_CHANNEL`              | No       | `stack`  | Use `daily` or stderr in containers.               |
| `LOG_STACK`                | No       | `single` | Use `daily` with `LOG_CHANNEL=stack` if preferred. |
| `LOG_LEVEL`                | No       | `debug`  | Set `warning` or `error` in production.            |
| `LOG_DAILY_DAYS`           | No       | `14`     | Retention for the daily channel.                   |
| `LOG_DEPRECATIONS_CHANNEL` | No       | `null`   | Optional.                                          |
| `LOG_SLACK_WEBHOOK_URL`    | No       | unset    | Secret if used.                                    |

Never log request bodies containing passwords, tokens, AI prompts, or private
data. The application logs only safe identifiers and exception classes for AI
and reminder failures.

## Database

| Variable          | Required | Default                                            | Production guidance                                                  |
| ----------------- | -------- | -------------------------------------------------- | -------------------------------------------------------------------- |
| `DB_CONNECTION`   | Yes      | `sqlite` in config; `pgsql` expected in production | Set `pgsql`.                                                         |
| `DB_URL`          | No       | unset                                              | Alternative to individual fields. Secret if it contains credentials. |
| `DB_HOST`         | Yes      | `127.0.0.1`                                        | PostgreSQL host.                                                     |
| `DB_PORT`         | Yes      | `5432`                                             | PostgreSQL port.                                                     |
| `DB_DATABASE`     | Yes      | `laravel`                                          | Production database name.                                            |
| `DB_USERNAME`     | Yes      | `root`                                             | Least-privilege application role.                                    |
| `DB_PASSWORD`     | Yes      | empty                                              | Secret.                                                              |
| `DB_SSLMODE`      | No       | `prefer`                                           | Use `require` or stricter for managed PostgreSQL when supported.     |
| `DB_FOREIGN_KEYS` | No       | `true`                                             | Keep enabled.                                                        |

SQLite is used only for local development and automated tests. Do not point
production at a SQLite file.

## Sessions

| Variable                     | Required | Default               | Production guidance                                                |
| ---------------------------- | -------- | --------------------- | ------------------------------------------------------------------ |
| `SESSION_DRIVER`             | Yes      | `database`            | Keep `database` or use Redis.                                      |
| `SESSION_LIFETIME`           | No       | `120`                 | Minutes of idle lifetime.                                          |
| `SESSION_EXPIRE_ON_CLOSE`    | No       | `false`               | Optional.                                                          |
| `SESSION_ENCRYPT`            | No       | `false`               | Set `true` in production.                                          |
| `SESSION_SECURE_COOKIE`      | No       | `null`                | Set `true` when serving HTTPS.                                     |
| `SESSION_HTTP_ONLY`          | No       | `true`                | Keep `true`.                                                       |
| `SESSION_SAME_SITE`          | No       | `lax`                 | Keep `lax` unless a documented cross-site flow requires otherwise. |
| `SESSION_PATH`               | No       | `/`                   | Keep unless the app is mounted under a subpath.                    |
| `SESSION_DOMAIN`             | No       | `null`                | Set only when sharing cookies across subdomains.                   |
| `SESSION_COOKIE`             | No       | derived from app name | Optional.                                                          |
| `SESSION_CONNECTION`         | No       | unset                 | Optional explicit DB connection for sessions.                      |
| `SESSION_TABLE`              | No       | `sessions`            | Keep the migrated table.                                           |
| `SESSION_STORE`              | No       | unset                 | Only for cache-backed session stores.                              |
| `SESSION_PARTITIONED_COOKIE` | No       | `false`               | Only for cross-site embedded contexts.                             |

## Cache and scheduler locks

| Variable                   | Required | Default                 | Production guidance                                  |
| -------------------------- | -------- | ----------------------- | ---------------------------------------------------- |
| `CACHE_STORE`              | Yes      | `database`              | Keep a shared store. The scheduler uses cache locks. |
| `CACHE_PREFIX`             | No       | derived from app name   | Optional. Must be unique per app/environment.        |
| `DB_CACHE_CONNECTION`      | No       | unset                   | Optional explicit connection.                        |
| `DB_CACHE_TABLE`           | No       | `cache`                 | Keep the migrated table.                             |
| `DB_CACHE_LOCK_CONNECTION` | No       | unset                   | Optional lock connection.                            |
| `DB_CACHE_LOCK_TABLE`      | No       | `cache_locks` (derived) | Keep the migrated table.                             |
| `CACHE_STORAGE_DISK`       | No       | unset                   | Only for the `storage` cache driver.                 |
| `CACHE_STORAGE_PATH`       | No       | `framework/cache/data`  | Only for the `storage` cache driver.                 |

The `cache` and `cache_locks` tables are required for
`withoutOverlapping()`/`onOneServer()` scheduler protection.

## Queue

| Variable               | Required | Default          | Production guidance                                                     |
| ---------------------- | -------- | ---------------- | ----------------------------------------------------------------------- |
| `QUEUE_CONNECTION`     | Yes      | `database`       | No queued jobs exist today. Keep `database` unless moving to Redis/SQS. |
| `DB_QUEUE_CONNECTION`  | No       | unset            | Optional explicit connection.                                           |
| `DB_QUEUE_TABLE`       | No       | `jobs`           | Keep the migrated table.                                                |
| `DB_QUEUE`             | No       | `default`        | Optional queue name.                                                    |
| `DB_QUEUE_RETRY_AFTER` | No       | `90`             | Must exceed worker timeout.                                             |
| `QUEUE_FAILED_DRIVER`  | No       | `database-uuids` | Keep for failed-job visibility.                                         |

If queued jobs are introduced, a supervised worker is required. See
[`DEPLOYMENT.md`](DEPLOYMENT.md) section 7.

## Mail

| Variable             | Required     | Default                     | Production guidance                                                                   |
| -------------------- | ------------ | --------------------------- | ------------------------------------------------------------------------------------- |
| `MAIL_MAILER`        | Yes          | `log`                       | Use `smtp`, `ses`, `postmark`, or `resend`. Never `log`/`array` in production.        |
| `MAIL_SCHEME`        | No           | `null`                      | Often `smtp` or `smtps`; follow provider guidance.                                    |
| `MAIL_URL`           | No           | unset                       | Alternative DSN. Secret if it contains credentials.                                   |
| `MAIL_HOST`          | Yes for SMTP | `127.0.0.1`                 | Provider SMTP host.                                                                   |
| `MAIL_PORT`          | Yes for SMTP | `2525`                      | Usually `587` or `465`; Render Free blocks both, so use `2525` or an HTTPS transport. |
| `MAIL_USERNAME`      | Yes for SMTP | `null`                      | Secret.                                                                               |
| `MAIL_PASSWORD`      | Yes for SMTP | `null`                      | Secret.                                                                               |
| `MAIL_FROM_ADDRESS`  | Yes          | `hello@example.com`         | Use a verified sender domain.                                                         |
| `MAIL_FROM_NAME`     | No           | app name                    | `SEIMBA`.                                                                             |
| `MAIL_EHLO_DOMAIN`   | No           | derived from `APP_URL`      | Optional.                                                                             |
| `MAIL_LOG_CHANNEL`   | No           | unset                       | Only for the `log` mailer.                                                            |
| `MAIL_SENDMAIL_PATH` | No           | `/usr/sbin/sendmail -bs -i` | Only for the `sendmail` mailer.                                                       |

Email verification and password reset depend on real mail delivery.

## AI provider

| Variable                   | Required    | Default          | Production guidance                                                       |
| -------------------------- | ----------- | ---------------- | ------------------------------------------------------------------------- |
| `AI_PROVIDER`              | No          | `openai`         | `openai` or `gemini`. Selects the provider label and default base URL.    |
| `AI_API_KEY`               | Conditional | empty            | Secret. If empty, the assistant returns a safe `not_configured` fallback. |
| `AI_BASE_URL`              | No          | provider default | Must be an HTTPS OpenAI-compatible endpoint.                              |
| `AI_MODEL`                 | No          | `gpt-4o-mini`    | Choose a model approved for production.                                   |
| `AI_TIMEOUT_SECONDS`       | No          | `12`             | Bound provider latency.                                                   |
| `AI_RETRIES`               | No          | `2`              | Capped at 3 by the service.                                               |
| `AI_MAX_MESSAGE_LENGTH`    | No          | `1200`           | Request validation limit.                                                 |
| `AI_MAX_CONTEXT_LENGTH`    | No          | `4000`           | System context limit.                                                     |
| `AI_RATE_LIMIT_PER_MINUTE` | No          | `20`             | Per authenticated user/IP.                                                |
| `AI_CONSENT_VERSION`       | No          | `2026-12`        | Bump when the consent text materially changes.                            |

AI context is consent-gated and default-deny. The provider key must never be
placed in a `VITE_*` variable or returned to the browser.

Gemini uses its official OpenAI-compatible endpoint:

```dotenv
AI_PROVIDER=gemini
AI_API_KEY=<gemini-api-key>
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_MODEL=<approved-gemini-model>
```

`AI_BASE_URL` may be either a base URL or a full `/chat/completions`
endpoint. Trailing slashes are normalized and the suffix is not duplicated.
If `AI_BASE_URL` is omitted while `AI_PROVIDER=gemini`, the Gemini base URL is
used automatically. The API key is sent as
`Authorization: Bearer <key>`, matching the OpenAI-compatible contract.

## Web Push (PWA)

Browser push is optional. When the VAPID keys are empty the application keeps
working and the profile card reports that push is unavailable.

| Variable                        | Required    | Default   | Production guidance                                                                           |
| ------------------------------- | ----------- | --------- | --------------------------------------------------------------------------------------------- |
| `VAPID_PUBLIC_KEY`              | Conditional | empty     | Public key returned to browsers. Generate once with `php artisan seimba:generate-vapid-keys`. |
| `VAPID_PRIVATE_KEY`             | Conditional | empty     | **Secret.** Server-side only. Never place it in a `VITE_*` variable or frontend code.         |
| `VAPID_SUBJECT`                 | Conditional | `APP_URL` | A `mailto:` address or HTTPS URL identifying the push contact.                                |
| `VAPID_TIMEOUT_SECONDS`         | No          | `5`       | Synchronous push request timeout. Keep short so reminders are not delayed.                    |
| `VAPID_CONNECT_TIMEOUT_SECONDS` | No          | `3`       | Push service connection timeout.                                                              |
| `VAPID_MAX_FAILURES`            | No          | `5`       | Failed deliveries before a browser subscription is removed.                                   |

Push endpoints are stored per browser and owned by one user. Logging out removes
the user's subscription rows so a second account on the same browser cannot
receive the previous user's lock-screen reminders. Push bodies are generic by
design; task titles, mood, and screen-time details stay inside the authenticated
application.

Web Push requires HTTPS in production. iOS Safari requires iOS 16.4 or newer and
the PWA to be installed on the Home Screen.

## Passkeys / WebAuthn

| Variable                      | Required | Default   | Production guidance                                                                  |
| ----------------------------- | -------- | --------- | ------------------------------------------------------------------------------------ |
| `PASSKEYS_USER_HANDLE_SECRET` | No       | `APP_KEY` | Optional dedicated secret. Changing it invalidates existing passkey handles. Secret. |

`APP_URL` must be the exact HTTPS origin used by browsers. The passkey relying
party ID and allowed origin are derived from it.

## Redis / AWS / optional services

| Variable                         | Required | Default               | Production guidance               |
| -------------------------------- | -------- | --------------------- | --------------------------------- |
| `REDIS_CLIENT`                   | No       | `phpredis`            | Only if Redis is used.            |
| `REDIS_HOST`                     | No       | `127.0.0.1`           | Redis host.                       |
| `REDIS_PASSWORD`                 | No       | `null`                | Secret if used.                   |
| `REDIS_PORT`                     | No       | `6379`                | Redis port.                       |
| `REDIS_DB`                       | No       | `0`                   | Default Redis database.           |
| `REDIS_CACHE_DB`                 | No       | `1`                   | Cache Redis database.             |
| `REDIS_PREFIX`                   | No       | derived from app name | Keep unique per environment.      |
| `AWS_ACCESS_KEY_ID`              | No       | empty                 | Secret if used.                   |
| `AWS_SECRET_ACCESS_KEY`          | No       | empty                 | Secret if used.                   |
| `AWS_DEFAULT_REGION`             | No       | `us-east-1`           | Match the bucket/queue region.    |
| `AWS_BUCKET`                     | No       | empty                 | Only if S3 storage is used.       |
| `AWS_USE_PATH_STYLE_ENDPOINT`    | No       | `true`                | Keep `true` for Supabase Storage S3 compatibility (path-style requests). |
| `AWS_URL`                        | No       | unset                 | Optional public/base URL for the S3 bucket. |
| `AWS_ENDPOINT`                   | No       | unset                 | Only for S3-compatible providers. |
| `POSTMARK_API_KEY`               | No       | unset                 | Secret.                           |
| `RESEND_API_KEY`                 | No       | unset                 | Secret.                           |
| `SLACK_BOT_USER_OAUTH_TOKEN`     | No       | unset                 | Secret.                           |
| `SLACK_BOT_USER_DEFAULT_CHANNEL` | No       | unset                 | Optional.                         |

## Profile photo storage

| Variable               | Required | Default                          | Production guidance |
| ---------------------- | -------- | -------------------------------- | ------------------- |
| `PROFILE_PHOTO_DISK`   | No       | `profile_photos`                 | Keep `profile_photos` for a mounted local disk, or set `s3` for S3-compatible object storage. |
| `PROFILE_PHOTO_ROOT`   | No       | `storage/app/profile-photos`     | Only for the local `profile_photos` disk. On Render, point it at a mounted persistent disk, e.g. `/var/data/seimba-profile-photos`. |
| `AWS_ACCESS_KEY_ID`    | If S3    | empty                            | Secret. Required when `PROFILE_PHOTO_DISK=s3`. |
| `AWS_SECRET_ACCESS_KEY`| If S3    | empty                            | Secret. Required when `PROFILE_PHOTO_DISK=s3`. |
| `AWS_DEFAULT_REGION`   | If S3    | `us-east-1`                      | For Supabase, copy the region from Storage → S3 Configuration. |
| `AWS_BUCKET`           | If S3    | empty                            | Bucket name. |
| `AWS_ENDPOINT`         | If S3    | unset                            | For Supabase, copy the endpoint from Storage → S3 Configuration. |
| `AWS_URL`              | No       | unset                            | Optional base URL. Photos are served through the app route, so this is generally unnecessary. |
| `AWS_USE_PATH_STYLE_ENDPOINT` | If S3 | `true`                        | Keep `true` for Supabase Storage S3 compatibility. |

Photos are persisted to `users.avatar_path` and served by the
`/profile/photo/{user}` route, so they survive refresh and re-login whenever the
configured disk is persistent. For production on Render, use a private Supabase
Storage bucket with `PROFILE_PHOTO_DISK=s3`; copy the endpoint/region/bucket and
credentials from Supabase Storage → S3 Configuration and store them only as
Render environment variables. Do not create a public bucket or ACL. A
container-local path on Render is ephemeral.

## Frontend build

| Variable        | Required | Default       | Production guidance                               |
| --------------- | -------- | ------------- | ------------------------------------------------- |
| `VITE_APP_NAME` | No       | `${APP_NAME}` | Public value only. Never put secrets in `VITE_*`. |

## Operational notes

- Run `php artisan optimize:clear` before changing environment values and
  `php artisan optimize` after the final values are set.
- Keep `.env` outside version control and readable only by the service user.
- Store secret values in a secret manager and inject them at deploy time.
- Never commit generated `APP_KEY` values, API keys, SMTP passwords, database
  passwords, VAPID private keys, or private user data.
