# SEIMBA on Render with Docker

This guide covers the production container only. It does not change SEIMBA
features and does not run migrations or touch Supabase configuration.

## 1. Image layout

- `Dockerfile` builds two stages:
    - `builder`: PHP 8.4 CLI + Composer + Node 24, installs production Composer
      dependencies, generates Wayfinder files, and builds Vite assets.
    - `runtime`: PHP 8.4 Apache with `pdo_pgsql`, OPcache, the document root at
      `/var/www/html/public`, and no Node.js or dev dependencies.
- `docker/entrypoint.sh` rewrites Apache's `Listen` and virtual host to the
  runtime `PORT`, fixes `storage/` and `bootstrap/cache/` permissions, checks
  the Apache configuration, and starts `apache2-foreground`.
- `.dockerignore` excludes `.env*`, `vendor/`, `node_modules/`, `public/build`,
  Vite dev files, logs, local databases, tests, and editor/tooling files.

The image contains no `.env`, API key, database password, VAPID private key, or
other credentials. All secrets must be set as Render environment variables.

The image does not prebuild Laravel's config cache: `config:cache` would freeze
the environment that existed during the Docker build. Laravel reads the Render
environment directly at runtime. Route/view caches are not prebuilt either;
`php artisan optimize` works with the current route set, but it is not needed
for this image.

## 2. Render web service settings

| Setting         | Value                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| Environment     | Docker                                                                    |
| Dockerfile path | `./Dockerfile`                                                            |
| Build command   | empty (Render builds the Dockerfile)                                      |
| Start command   | empty (image `CMD` starts Apache)                                         |
| Health check    | `/up`                                                                     |
| Plan            | Free (512 MB) is supported; Render does not recommend Free for production |

Render injects `PORT` (default `10000`). The entrypoint makes Apache listen on
that value, so no port needs to be hardcoded. Render also terminates TLS and
forwards `X-Forwarded-*` headers; set:

```dotenv
TRUSTED_PROXIES=*
```

The application config is in `config/trustedproxy.php`; Laravel's global
`TrustProxies` middleware is enabled by the framework, so `bootstrap/app.php`
does not need a code change.

## 3. Required environment variables

Set these in Render. Use a secret manager for every value marked secret.

```dotenv
APP_NAME=SEIMBA
APP_ENV=production
APP_DEBUG=false
APP_KEY=<generated-once>
APP_URL=https://<service-name>.onrender.com

LOG_CHANNEL=stderr
LOG_LEVEL=warning

DB_CONNECTION=pgsql
DB_HOST=<supabase-pooler-or-host>
DB_PORT=<supabase-port>
DB_DATABASE=<supabase-database>
DB_USERNAME=<supabase-user>
DB_PASSWORD=<secret>
DB_SSLMODE=require

SESSION_DRIVER=database
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=lax

CACHE_STORE=database
QUEUE_CONNECTION=database

TRUSTED_PROXIES=*
```

For Supabase, prefer the **shared pooler in session mode** (port `5432`) or
a direct IPv4 connection. Do not use the shared transaction pooler on port
`6543`: Laravel's PostgreSQL driver uses prepared statements, which transaction
mode does not support. Use the exact pooler host and username from the Supabase
Connect dialog; the pooled username differs from the direct one.

Add the existing AI and Web Push variables only when those features are enabled:

```dotenv
AI_PROVIDER=openai
AI_API_KEY=<secret>
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=<approved-model>

VAPID_PUBLIC_KEY=<public-key>
VAPID_PRIVATE_KEY=<secret>
VAPID_SUBJECT=mailto:admin@example.com
```

Do not put any of these values in the Dockerfile, repository, or image.

Generate `APP_KEY` once on a trusted machine, never in the web container:

```bash
php artisan key:generate --show
```

The entrypoint refuses to start when `APP_KEY` is empty, so a misconfigured
deploy fails in the logs instead of serving broken sessions.

## 4. Database and migrations

The Supabase schema is managed manually with
[`database/supabase/schema.sql`](../database/supabase/schema.sql) as described
in [`database/supabase/README.md`](../database/supabase/README.md). This image
does not run migrations at startup.

After the schema and its 31 migration records exist, `php artisan migrate
--force` should report **Nothing to migrate**. For an existing database created
before the `avatar_path` migration, run `php artisan migrate --force` to add the
nullable column without touching existing user rows. On Render Free, shell access and
one-off jobs are not available, so a migration cannot be run from the Render
dashboard. Do not add `php artisan migrate` to the container start command.

### Profile photos dengan Supabase Storage (S3 compatibility)

Prioritas gratis untuk production adalah menyimpan foto di **bucket Supabase
Storage private** dan mengaksesnya lewat disk `s3` Laravel. Aplikasi menyajikan
foto melalui route `/profile/photo/{user}`, jadi bucket **tidak perlu** dibuat
public dan tidak memerlukan ACL.

1. Di Supabase Dashboard, buat bucket private (misalnya `seimba-profile-photos`).
   Jangan aktifkan public bucket/ACL hanya agar foto tampil.
2. Buka **Storage → S3 Configuration** dan salin nilai **endpoint**, **region**,
   **bucket**, serta **access key/secret key** yang ditampilkan di halaman
   tersebut. Nilai endpoint dan region harus sama persis dengan halaman itu.
3. Isi environment variables berikut di Render (simpan credential hanya di
   environment variables Render, jangan di repository):
   ```dotenv
   PROFILE_PHOTO_DISK=s3
   AWS_ACCESS_KEY_ID=<secret-dari-render>
   AWS_SECRET_ACCESS_KEY=<secret-dari-render>
   AWS_DEFAULT_REGION=<region-dari-S3-Configuration-Supabase>
   AWS_BUCKET=<nama-bucket-private>
   AWS_ENDPOINT=<endpoint-dari-S3-Configuration-Supabase>
   AWS_USE_PATH_STYLE_ENDPOINT=true
   ```
4. Jangan mengisi `AWS_URL` kecuali diperlukan; file tetap dilayani lewat route
   Laravel dan path relatifnya disimpan di `users.avatar_path`.
5. Tidak perlu mengubah konfigurasi Supabase lain atau membuat bucket public.

Alternatif lokal (bukan default production): Render persistent disk memerlukan
instance berbayar dan ditagih per GB. Jika memilih opsi itu, mount disk dan set
`PROFILE_PHOTO_DISK=profile_photos` serta
`PROFILE_PHOTO_ROOT=/var/data/seimba-profile-photos`; entrypoint hanya
menyesuaikan permission direktori tersebut. Filesystem container tanpa mount
tetap dianggap ephemeral dan tidak boleh diandalkan untuk foto production.

## 5. Render Free limitations

- 0.1 CPU / 512 MB RAM. The image uses a small Apache prefork pool (4 workers)
  and a 192 MB PHP memory limit to fit this plan.
- The service spins down after 15 minutes without traffic; the next request
  takes about a minute to start it.
- The filesystem is ephemeral. SEIMBA keeps sessions, cache, notifications and
  application data in PostgreSQL, and logs to stderr. Files written under
  `storage/` (including profile photos using the default disk) are lost on
  restart. Render persistent disks require a paid instance and are billed per GB;
  alternatively configure S3-compatible object storage (usage-based billing).
- Outbound SMTP on ports `25`, `465`, and `587` is blocked. Use a mail provider
  that accepts SMTP on an allowed port such as `2525`, or add an HTTPS mail
  transport to `composer.lock`. Do not use `MAIL_MAILER=log` for real users:
  with `LOG_CHANNEL=stderr`, the full message body (including verification and
  password-reset tokens) is written to Render's logs. If email is intentionally
  out of scope for a private test deployment, treat those logs as sensitive and
  disable the related account flows. The current `composer.lock` does not
  include an API-based mail transport.
- Free web services cannot run one-off jobs, shell commands, background
  workers, or cron services. Smart Reminders need a scheduler, so they are not
  active on the Free plan without an external scheduler; do not add a scheduler
  to the web container.
- Free web services cannot receive private-network traffic. Supabase is reached
  outbound, so this does not block the database connection.
- Render may suspend a Free service that initiates an uncommonly high volume of
  outbound traffic (database queries, AI API calls, and similar). This is a
  platform limit, not an application configuration error.

## 6. Build requirements

The Docker build needs outbound HTTPS access to:

- Packagist / GitHub for Composer packages,
- the npm registry for frontend packages,
- `fonts.bunny.net` for the Instrument Sans fonts fetched by
  `laravel-vite-plugin`.

The font fetch happens during `npm run build`. If the build host cannot reach
`fonts.bunny.net`, the Vite build fails before the image is produced.

## 7. Local verification (when Docker is available)

```bash
docker build -t seimba:local .

docker run --rm \
  -p 8080:80 \
  -e APP_ENV=production \
  -e APP_DEBUG=false \
  -e APP_KEY="<generated-key>" \
  -e APP_URL="http://localhost:8080" \
  -e LOG_CHANNEL=stderr \
  seimba:local
```

Then check the health endpoint:

```bash
curl -i http://localhost:8080/up
```

Expected: `HTTP/1.1 200 OK`. The `/up` route does not query the database, so it
works before Supabase credentials are supplied. A full page smoke test needs a
reachable PostgreSQL database.

Also verify the image does not contain secrets:

```bash
docker run --rm --entrypoint sh seimba:local \
  -c 'test ! -e .env && echo ".env absent"'
docker history --no-trunc seimba:local | grep -iE 'password|secret|api[_-]?key' || true
```

## 8. Deployment order

1. Build and push/select the image in Render.
2. Set the environment variables above.
3. Confirm the Supabase schema was applied manually.
4. Deploy the web service.
5. Check `/up` and the Render logs.
6. Run the application smoke tests (login, dashboard, tasks, Screen Time, AI,
   notifications) according to the production checklist.
