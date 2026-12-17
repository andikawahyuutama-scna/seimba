#!/usr/bin/env bash
set -euo pipefail

# Render injects PORT at runtime. Local `docker run` falls back to 80.
PORT="${PORT:-80}"

if ! [[ "${PORT}" =~ ^[0-9]+$ ]] || [ "${PORT}" -lt 1 ] || [ "${PORT}" -gt 65535 ]; then
    echo "SEIMBA: invalid PORT '${PORT}'" >&2
    exit 1
fi

if [ -z "${APP_KEY:-}" ]; then
    echo "SEIMBA: APP_KEY is not set. Configure it in the Render environment." >&2
    exit 1
fi

# Apache must listen on the port Render assigns. Rewrite the configuration on
# every start so a reused container also follows a changed PORT value.
printf 'Listen %s\n' "${PORT}" > /etc/apache2/ports.conf
sed -ri "s/^<VirtualHost \*:[0-9]+>.*$/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/seimba.conf
if ! grep -qx "<VirtualHost \*:${PORT}>" /etc/apache2/sites-available/seimba.conf; then
    echo "SEIMBA: could not apply PORT ${PORT} to the Apache virtual host." >&2
    exit 1
fi

# Keep storage and framework caches writable after image extraction or when a
# platform mounts an empty directory over them.
mkdir -p \
    storage/app/private \
    storage/app/public \
    storage/app/profile-photos \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache
chmod -R ug+rwX storage bootstrap/cache

# When the local profile-photo disk uses a custom root (for example a Render
# persistent disk), make only that configured directory writable by Apache's
# www-data worker. Production can use Supabase Storage (PROFILE_PHOTO_DISK=s3)
# instead, so the container filesystem is never assumed to be persistent.
if [ "${PROFILE_PHOTO_DISK:-profile_photos}" = "profile_photos" ] && [ -n "${PROFILE_PHOTO_ROOT:-}" ]; then
    case "${PROFILE_PHOTO_ROOT}" in
        /*) ;;
        *)
            echo "SEIMBA: PROFILE_PHOTO_ROOT must be an absolute path." >&2
            exit 1
            ;;
    esac

    # Canonicalize before probing so paths such as /var/data/../etc or a
    # symlink cannot bypass the protected-directory checks below.
    profile_photo_root="$(realpath -m -- "${PROFILE_PHOTO_ROOT}")"
    app_root="$(pwd)"

    if [ "${profile_photo_root}" = "/" ]; then
        echo "SEIMBA: PROFILE_PHOTO_ROOT must not be /." >&2
        exit 1
    fi

    case "${profile_photo_root}" in
        /app|/bin|/boot|/dev|/etc|/home|/lib|/lib32|/lib64|/libx32|/opt|/proc|/root|/run|/sbin|/srv|/sys|/tmp|/usr|/var|/var/backups|/var/cache|/var/lib|/var/local|/var/lock|/var/log|/var/mail|/var/spool|/var/tmp|/var/www|/var/www/html)
            echo "SEIMBA: PROFILE_PHOTO_ROOT must not point to a system or application directory: ${profile_photo_root}" >&2
            exit 1
            ;;
    esac

    # Reject the application directory itself and any ancestor of it.
    if [ "${profile_photo_root}" = "${app_root}" ]; then
        echo "SEIMBA: PROFILE_PHOTO_ROOT must not point to the application directory: ${profile_photo_root}" >&2
        exit 1
    fi
    case "${app_root}" in
        "${profile_photo_root}/"*)
            echo "SEIMBA: PROFILE_PHOTO_ROOT must not contain the application directory: ${profile_photo_root}" >&2
            exit 1
            ;;
    esac

    mkdir -p "${profile_photo_root}"
    chown www-data:www-data "${profile_photo_root}"
    chmod ug+rwX "${profile_photo_root}"
fi

# Fail fast on a broken Apache configuration instead of starting a container
# that cannot serve requests.
apache2ctl configtest

exec "$@"
