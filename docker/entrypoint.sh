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
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache
chmod -R ug+rwX storage bootstrap/cache

# Fail fast on a broken Apache configuration instead of starting a container
# that cannot serve requests.
apache2ctl configtest

exec "$@"
