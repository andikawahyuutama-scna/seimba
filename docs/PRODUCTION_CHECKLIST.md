# SEIMBA Production Checklist

Use this checklist before every production deployment. A checked box must be
verified on the target environment, not assumed from local development.

Release: `________________`  
Target environment: `________________`  
Deployment owner: `________________`  
Planned window: `________________`  
Approved by: `________________`

## 1. Pre-deployment

- [ ] Release is reviewed and approved.
- [ ] Working tree is clean or the release artifact is built from a tagged
      commit.
- [ ] Previous release directory is retained for rollback.
- [ ] A fresh PostgreSQL backup exists and its restore has been validated.
- [ ] Backup location and retention are recorded.
- [ ] No `.env`, credentials, database dumps, or private data are tracked in Git.
- [ ] `git status` and `git diff` have been reviewed.
- [ ] `php artisan migrate:status` shows only expected pending migrations.
- [ ] Duplicate pre-checks have been run for releases adding unique indexes
      (see `DEPLOYMENT.md` section 9).
- [ ] No `migrate:fresh`, `db:wipe`, or destructive database command is planned.

## 2. Application configuration

- [ ] `APP_ENV=production`.
- [ ] `APP_DEBUG=false`.
- [ ] `APP_KEY` is set and backed up in the secret manager.
- [ ] `APP_URL` is the exact HTTPS origin.
- [ ] `APP_NAME=SEIMBA`.
- [ ] If Web Push is enabled: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and
      `VAPID_SUBJECT` are set in the host environment. The private key is not in
      Git, logs, or any `VITE_*` variable.
- [ ] `LOG_CHANNEL` and `LOG_LEVEL` are production-appropriate
      (`daily`/`warning`, or stderr in containers).
- [ ] Debug output is not exposed to users.
- [ ] `.env` permissions restrict access to the service user.

## 3. Database

- [ ] `DB_CONNECTION=pgsql`.
- [ ] PostgreSQL host, port, database, user, and password are correct.
- [ ] The application role is least-privilege (not a superuser).
- [ ] `DB_SSLMODE` matches the provider requirement.
- [ ] Migrations applied forward with `php artisan migrate --force`.
- [ ] `php artisan migrate:status` shows no unexpected pending migration.
- [ ] `jsonb` columns, foreign keys, cascades, and unique indexes exist.
- [ ] Database timezone/application timezone assumptions are documented
      (`Asia/Jakarta`).
- [ ] Connection pool/size is appropriate for PHP-FPM concurrency.

## 4. Security

- [ ] HTTPS is enforced at the proxy/web server.
- [ ] `SESSION_SECURE_COOKIE=true`.
- [ ] `SESSION_ENCRYPT=true`.
- [ ] `SESSION_HTTP_ONLY=true`.
- [ ] `SESSION_SAME_SITE=lax` (or a documented alternative).
- [ ] Trusted proxies are configured if TLS terminates outside PHP-FPM.
- [ ] `APP_URL` matches the passkey origin.
- [ ] `APP_KEY` and `PASSKEYS_USER_HANDLE_SECRET` rotation impact is understood.
- [ ] AI, privacy, notification, preference, login, and password-confirmation
      rate limits are active.
- [ ] Public document root is `public/`; `.env`, `storage/`, `vendor/`, and
      `node_modules/` are not web-accessible.
- [ ] `storage/` and `bootstrap/cache/` are writable by the service user only.
- [ ] Optional hardening reviewed: HSTS, CSP, security headers, WAF.

## 5. Mail

- [ ] `MAIL_MAILER` is a real transport (`smtp`, `ses`, `postmark`, `resend`).
- [ ] SMTP/provider credentials are loaded from the secret manager.
- [ ] Sender domain has SPF, DKIM, and DMARC configured.
- [ ] `MAIL_FROM_ADDRESS` is a valid, monitored mailbox.
- [ ] Email verification delivery has been tested.
- [ ] Password reset delivery and link expiration have been tested.
- [ ] Bounce/complaint handling is assigned to an owner.

## 6. AI provider

- [ ] `AI_API_KEY` is present in the secret manager, or AI is intentionally
      disabled.
- [ ] `AI_PROVIDER`, `AI_BASE_URL`, and `AI_MODEL` are approved for production.
      For Gemini: `AI_PROVIDER=gemini`,
      `AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/`,
      and an approved Gemini model.
- [ ] The base URL ends in exactly one `/chat/completions` (no duplicated
      suffix) after trailing-slash normalization.
- [ ] Timeout and retry values are appropriate.
- [ ] Missing-key fallback returns a safe response.
- [ ] Provider failure/empty response fallback has been tested.
- [ ] Consent-gated context is verified (default deny).
- [ ] The API key is absent from frontend bundles, Inertia props, logs, and API
      responses.
- [ ] Provider data-processing terms and retention are reviewed.

## 7. Build and optimization

- [ ] `composer install --no-dev --optimize-autoloader` completed.
- [ ] `npm ci` completed from the lockfile.
- [ ] `npm run build` completed successfully.
- [ ] `public/build/manifest.json` exists in the release.
- [ ] PWA assets exist in the release: `public/manifest.webmanifest`,
      `public/sw.js`, and `public/icons/*.png`.
- [ ] `php artisan optimize:clear` run before final cache build.
- [ ] `php artisan optimize` completed successfully.
- [ ] `php artisan route:cache` compatibility verified (route set currently
      supports it).
- [ ] PHP-FPM opcache is reset/restarted for the new release.

## 8. Scheduler

- [ ] Cache store is shared (`CACHE_STORE=database` or Redis).
- [ ] `cache` and `cache_locks` tables exist.
- [ ] `php artisan schedule:list` shows `seimba:send-reminders` every 15 minutes.
- [ ] Cron entry exists:
      `* * * * * cd /path/to/current && php artisan schedule:run`.
- [ ] Scheduler log is writable and monitored.
- [ ] `withoutOverlapping` and `onOneServer` are effective.
- [ ] A manual `php artisan seimba:send-reminders` run succeeds.
- [ ] Reminder deduplication was observed on a second run.
- [ ] Host cron/scheduler execution is confirmed on the target environment.
- [ ] If Web Push is enabled, an authorized manual run confirms a generic push
      reaches a subscribed browser. Do not mark push active before this test.

## 9. Queue

- [ ] Current release has no queued jobs requiring a worker, or a supervised
      worker is configured.
- [ ] If a worker exists: `jobs`, `job_batches`, and `failed_jobs` tables exist.
- [ ] If a worker exists: `queue:work --tries=3 --timeout=90` is supervised.
- [ ] If a worker exists: `queue:restart` is part of the deploy step.
- [ ] If a worker exists: failed-job monitoring is in place.

## 10. Post-deployment smoke tests

- [ ] `GET /up` returns HTTP 200.
- [ ] HTTPS redirect works; no mixed-content warnings.
- [ ] Session cookie has `Secure` and `HttpOnly` flags.
- [ ] Registration works.
- [ ] Email verification works.
- [ ] Login and logout work.
- [ ] Password reset works.
- [ ] Dashboard loads real data.
- [ ] Task create/edit/complete/delete works.
- [ ] Daily check-in works.
- [ ] Screen-time entry works.
- [ ] Digital detox challenge start/progress works.
- [ ] Garden care/purchase works.
- [ ] Personal insight and weekly report load.
- [ ] AI assistant works with consent and falls back safely without consent or
      without a key.
- [ ] Notifications load, mark read, and delete.
- [ ] If Web Push is enabled: `/push/subscriptions` returns `enabled: true`, the
      push card shows the browser state, and enabling/disabling works over HTTPS.
- [ ] The service worker registers without caching authenticated pages or JSON.
- [ ] A notification click opens only a same-origin SEIMBA path.
- [ ] Logging out removes the browser push subscription from the database.
- [ ] Privacy consent update and data export work.
- [ ] Profile update and account deletion confirmation work.
- [ ] No new errors in application logs.
- [ ] No secrets appear in logs, responses, or browser bundles.
- [ ] Scheduler log shows successful runs.
- [ ] No unexpected queue failures.

## 11. Rollback readiness

- [ ] Previous release directory is available.
- [ ] Previous release's environment requirements are compatible with the new
      schema.
- [ ] Database backup timestamp is recorded.
- [ ] The team knows that destructive migrations must be rolled forward or
      restored from backup, not blindly rolled back.
- [ ] Rollback owner and communication channel are assigned.

## 12. Sign-off

- [ ] Deployment completed and smoke-tested.
- [ ] Monitoring/alerts are active.
- [ ] Backup schedule is active.
- [ ] Release notes and known issues are recorded.
- [ ] Production deployment was explicitly authorized.

Deployment result: `________________`  
Completed at: `________________`  
Notes: `________________`
