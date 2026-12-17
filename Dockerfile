# syntax=docker/dockerfile:1.7

# ---------------------------------------------------------------------------
# SEIMBA production image
#
# - PHP 8.4 (composer.lock requires PHP >= 8.4.1 through symfony/* 8.2).
# - Node 24 only in the builder stage, because Vite 8 / vite-plus require
#   Node 22.18+, 24.11+, or 26+.
# - Composer dependencies and Vite assets are built once at image build time.
# - The runtime image contains no Node.js, no dev dependencies, no .env and no
#   credentials. All configuration is read from the host environment at runtime.
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# Stage 1: build PHP dependencies and frontend assets
# ---------------------------------------------------------------------------
FROM php:8.4-cli-bookworm AS builder

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_NO_INTERACTION=1

# libstdc++6 is required by the Node binary copied from the official Node image.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libstdc++6 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer

# Vite is executed during the build, and the Wayfinder Vite plugin runs
# `php artisan wayfinder:generate`, so Node and PHP must exist in this stage.
COPY --from=node:24-bookworm-slim /usr/local/bin/node /usr/local/bin/node
COPY --from=node:24-bookworm-slim /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -sf ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -sf ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx \
    && node --version \
    && npm --version

WORKDIR /var/www/html

# Install production PHP dependencies first so Docker can cache this layer.
COPY composer.json composer.lock ./
RUN composer install \
        --no-dev \
        --no-interaction \
        --no-progress \
        --prefer-dist \
        --no-scripts \
        --no-autoloader

# Install frontend dependencies from the lockfile, including devDependencies
# (Vite, TypeScript and the Laravel Vite plugins are build-time tools).
# NODE_ENV is deliberately not set here: `npm ci` must install devDependencies,
# and `vite build` defaults to production only when NODE_ENV is not
# "development".
COPY package.json package-lock.json .npmrc ./
RUN npm ci --include=dev --no-audit --no-fund

COPY . .

# package:discover runs through dump-autoload and writes bootstrap/cache files.
# The generated files use /var/www/html paths, which is also the runtime path.
RUN mkdir -p \
        bootstrap/cache \
        storage/framework/cache/data \
        storage/framework/sessions \
        storage/framework/views \
        storage/logs \
    && composer dump-autoload --no-dev --optimize --no-interaction \
    && NODE_ENV=production npm run build \
    && rm -rf node_modules

# ---------------------------------------------------------------------------
# Stage 2: production runtime (Apache + PHP)
# ---------------------------------------------------------------------------
FROM php:8.4-apache-bookworm AS runtime

# Safe defaults only. Real values (APP_KEY, database, mail, AI, VAPID, ...)
# must come from the Render environment, never from this image.
ENV APP_ENV=production \
    APP_DEBUG=false \
    LOG_CHANNEL=stderr \
    LOG_LEVEL=warning \
    PORT=80

# The official PHP image already enables OPcache; only pdo_pgsql is missing.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 libpq-dev \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql \
    && apt-get purge -y --auto-remove libpq-dev \
    && rm -rf /var/lib/apt/lists/* \
    && a2enmod rewrite setenvif \
    && (a2dissite 000-default || true)

COPY docker/php.ini /usr/local/etc/php/conf.d/zz-seimba.ini
COPY docker/apache-vhost.conf /etc/apache2/sites-available/seimba.conf
COPY docker/mpm_prefork.conf /etc/apache2/mods-available/mpm_prefork.conf

RUN a2ensite seimba \
    && printf '\nServerTokens Prod\nServerSignature Off\nServerName localhost\nTraceEnable Off\n' >> /etc/apache2/apache2.conf

COPY --from=builder --chown=www-data:www-data /var/www/html /var/www/html

COPY docker/entrypoint.sh /usr/local/bin/seimba-entrypoint
RUN chmod +x /usr/local/bin/seimba-entrypoint \
    && mkdir -p \
        /var/www/html/bootstrap/cache \
        /var/www/html/storage/app/private \
        /var/www/html/storage/app/public \
        /var/www/html/storage/app/profile-photos \
        /var/www/html/storage/framework/cache/data \
        /var/www/html/storage/framework/sessions \
        /var/www/html/storage/framework/views \
        /var/www/html/storage/logs \
    && chown -R www-data:www-data /var/www/html/storage /var/www/html/bootstrap/cache

WORKDIR /var/www/html

# Local fallback is 80; Render injects PORT (default 10000) and the entrypoint
# rewrites Apache's Listen/vhost before starting.
EXPOSE 80

ENTRYPOINT ["seimba-entrypoint"]
CMD ["apache2-foreground"]
