-- SEIMBA — Supabase PostgreSQL schema
-- Generated from all 31 Laravel migrations in database/migrations.
--
-- Manual execution target: Supabase Dashboard -> SQL Editor.
-- This script is additive-only for the application's public schema. It does
-- not touch Supabase system schemas (auth, storage, extensions, etc.) and it
-- does not contain any local user data or credentials.
--
-- Every statement runs in one transaction. If any statement fails, PostgreSQL
-- rolls back the transaction; fix the cause and run the complete script again
-- on a clean target before committing migration records.
--
-- Laravel migration batches in the final INSERT section match the project's
-- `php artisan migrate:status` output. All 31 migrations are recorded once.

BEGIN;

SET LOCAL search_path = public;

-- ---------------------------------------------------------------------------
-- Laravel migration repository (created automatically by Laravel's migrator)
-- ---------------------------------------------------------------------------

CREATE TABLE public.migrations (
    id serial NOT NULL,
    migration varchar(255) NOT NULL,
    batch integer NOT NULL,
    CONSTRAINT migrations_pkey PRIMARY KEY (id)
);

-- ---------------------------------------------------------------------------
-- Migration: 0001_01_01_000000_create_users_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.users (
    id bigserial NOT NULL,
    name varchar(255) NOT NULL,
    email varchar(255) NOT NULL,
    email_verified_at timestamp(0) without time zone,
    password varchar(255) NOT NULL,
    remember_token varchar(100),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE TABLE public.password_reset_tokens (
    email varchar(255) NOT NULL,
    token varchar(255) NOT NULL,
    created_at timestamp(0) without time zone,
    CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (email)
);

CREATE TABLE public.sessions (
    id varchar(255) NOT NULL,
    user_id bigint,
    ip_address varchar(45),
    user_agent text,
    payload text NOT NULL,
    last_activity integer NOT NULL,
    CONSTRAINT sessions_pkey PRIMARY KEY (id)
);

CREATE INDEX sessions_user_id_index ON public.sessions (user_id);
CREATE INDEX sessions_last_activity_index ON public.sessions (last_activity);

-- ---------------------------------------------------------------------------
-- Migration: 0001_01_01_000001_create_cache_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.cache (
    key varchar(255) NOT NULL,
    value text NOT NULL,
    expiration bigint NOT NULL,
    CONSTRAINT cache_pkey PRIMARY KEY (key)
);

CREATE INDEX cache_expiration_index ON public.cache (expiration);

CREATE TABLE public.cache_locks (
    key varchar(255) NOT NULL,
    owner varchar(255) NOT NULL,
    expiration bigint NOT NULL,
    CONSTRAINT cache_locks_pkey PRIMARY KEY (key)
);

CREATE INDEX cache_locks_expiration_index ON public.cache_locks (expiration);

-- ---------------------------------------------------------------------------
-- Migration: 0001_01_01_000002_create_jobs_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.jobs (
    id bigserial NOT NULL,
    queue varchar(255) NOT NULL,
    payload text NOT NULL,
    attempts smallint NOT NULL,
    reserved_at integer,
    available_at integer NOT NULL,
    created_at integer NOT NULL,
    CONSTRAINT jobs_pkey PRIMARY KEY (id)
);

CREATE INDEX jobs_queue_index ON public.jobs (queue);

CREATE TABLE public.job_batches (
    id varchar(255) NOT NULL,
    name varchar(255) NOT NULL,
    total_jobs integer NOT NULL,
    pending_jobs integer NOT NULL,
    failed_jobs integer NOT NULL,
    failed_job_ids text NOT NULL,
    options text,
    cancelled_at integer,
    created_at integer NOT NULL,
    finished_at integer,
    CONSTRAINT job_batches_pkey PRIMARY KEY (id)
);

CREATE TABLE public.failed_jobs (
    id bigserial NOT NULL,
    uuid varchar(255) NOT NULL,
    connection varchar(255) NOT NULL,
    queue varchar(255) NOT NULL,
    payload text NOT NULL,
    exception text NOT NULL,
    failed_at timestamp(0) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT failed_jobs_pkey PRIMARY KEY (id),
    CONSTRAINT failed_jobs_uuid_unique UNIQUE (uuid)
);

CREATE INDEX failed_jobs_connection_queue_failed_at_index
    ON public.failed_jobs (connection, queue, failed_at);

-- ---------------------------------------------------------------------------
-- Migration: 2024_01_01_000000_create_passkeys_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.passkeys (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    name varchar(255) NOT NULL,
    credential_id varchar(255) NOT NULL,
    credential json NOT NULL,
    last_used_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT passkeys_pkey PRIMARY KEY (id),
    CONSTRAINT passkeys_credential_id_unique UNIQUE (credential_id),
    CONSTRAINT passkeys_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX passkeys_user_id_index ON public.passkeys (user_id);

-- ---------------------------------------------------------------------------
-- Migration: 2025_08_14_170933_add_two_factor_columns_to_users_table
-- ---------------------------------------------------------------------------

ALTER TABLE public.users ADD COLUMN two_factor_secret text;
ALTER TABLE public.users ADD COLUMN two_factor_recovery_codes text;
ALTER TABLE public.users ADD COLUMN two_factor_confirmed_at timestamp(0) without time zone;

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_09_231501_create_user_preferences_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.user_preferences (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    preferences jsonb,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT user_preferences_pkey PRIMARY KEY (id),
    CONSTRAINT user_preferences_user_id_unique UNIQUE (user_id),
    CONSTRAINT user_preferences_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144731_create_tasks_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.tasks (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    title varchar(255) NOT NULL,
    description text,
    priority varchar(255) DEFAULT 'medium' NOT NULL,
    status varchar(255) DEFAULT 'pending' NOT NULL,
    due_at timestamp(0) without time zone,
    estimated_duration_minutes integer,
    completed_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT tasks_pkey PRIMARY KEY (id),
    CONSTRAINT tasks_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX tasks_user_id_status_index ON public.tasks (user_id, status);
CREATE INDEX tasks_user_id_due_at_index ON public.tasks (user_id, due_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144732_create_activities_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.activities (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    task_id bigint,
    activity_type varchar(255) NOT NULL,
    title varchar(255) NOT NULL,
    started_at timestamp(0) without time zone,
    ended_at timestamp(0) without time zone,
    duration_minutes integer,
    is_offline boolean DEFAULT false NOT NULL,
    metadata jsonb,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT activities_pkey PRIMARY KEY (id),
    CONSTRAINT activities_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE,
    CONSTRAINT activities_task_id_foreign
        FOREIGN KEY (task_id) REFERENCES public.tasks (id) ON DELETE SET NULL
);

CREATE INDEX activities_user_id_started_at_index
    ON public.activities (user_id, started_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144733_create_recommendations_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.recommendations (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    recommendation_type varchar(255) NOT NULL,
    title varchar(255) NOT NULL,
    message text NOT NULL,
    rationale text,
    priority varchar(255) DEFAULT 'medium' NOT NULL,
    status varchar(255) DEFAULT 'active' NOT NULL,
    context jsonb,
    generated_at timestamp(0) without time zone NOT NULL,
    expires_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT recommendations_pkey PRIMARY KEY (id),
    CONSTRAINT recommendations_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX recommendations_user_id_status_index
    ON public.recommendations (user_id, status);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144734_create_recommendation_logs_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.recommendation_logs (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    recommendation_id bigint,
    analysis_type varchar(255) NOT NULL,
    input_snapshot jsonb,
    output_snapshot jsonb,
    engine_version varchar(255),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT recommendation_logs_pkey PRIMARY KEY (id),
    CONSTRAINT recommendation_logs_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE,
    CONSTRAINT recommendation_logs_recommendation_id_foreign
        FOREIGN KEY (recommendation_id) REFERENCES public.recommendations (id) ON DELETE SET NULL
);

CREATE INDEX recommendation_logs_user_id_created_at_index
    ON public.recommendation_logs (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144735_create_challenges_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.challenges (
    id bigserial NOT NULL,
    title varchar(255) NOT NULL,
    description text,
    category varchar(255),
    difficulty varchar(255) DEFAULT 'easy' NOT NULL,
    target_value integer,
    target_unit varchar(255),
    points_reward integer DEFAULT 0 NOT NULL,
    starts_at timestamp(0) without time zone,
    ends_at timestamp(0) without time zone,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT challenges_pkey PRIMARY KEY (id)
);

CREATE INDEX challenges_is_active_starts_at_ends_at_index
    ON public.challenges (is_active, starts_at, ends_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144736_create_user_challenges_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.user_challenges (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    challenge_id bigint NOT NULL,
    status varchar(255) DEFAULT 'in_progress' NOT NULL,
    progress_value integer DEFAULT 0 NOT NULL,
    started_at timestamp(0) without time zone,
    completed_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT user_challenges_pkey PRIMARY KEY (id),
    CONSTRAINT user_challenges_user_id_challenge_id_unique UNIQUE (user_id, challenge_id),
    CONSTRAINT user_challenges_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE,
    CONSTRAINT user_challenges_challenge_id_foreign
        FOREIGN KEY (challenge_id) REFERENCES public.challenges (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144737_create_user_gardens_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.user_gardens (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    name varchar(255) DEFAULT 'My Garden' NOT NULL,
    level integer DEFAULT 1 NOT NULL,
    experience integer DEFAULT 0 NOT NULL,
    garden_state jsonb,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT user_gardens_pkey PRIMARY KEY (id),
    CONSTRAINT user_gardens_user_id_unique UNIQUE (user_id),
    CONSTRAINT user_gardens_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144738_create_garden_items_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.garden_items (
    id bigserial NOT NULL,
    name varchar(255) NOT NULL,
    description text,
    item_type varchar(255) NOT NULL,
    cost_points integer DEFAULT 0 NOT NULL,
    asset_key varchar(255),
    rarity varchar(255) DEFAULT 'common' NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT garden_items_pkey PRIMARY KEY (id)
);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144739_create_points_transactions_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.points_transactions (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    transaction_type varchar(255) NOT NULL,
    amount integer NOT NULL,
    source_type varchar(255),
    source_id bigint,
    description text,
    metadata jsonb,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT points_transactions_pkey PRIMARY KEY (id),
    CONSTRAINT points_transactions_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX points_transactions_user_id_created_at_index
    ON public.points_transactions (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144740_create_screen_time_imports_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.screen_time_imports (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    source_type varchar(255) NOT NULL,
    status varchar(255) DEFAULT 'pending' NOT NULL,
    original_filename varchar(255),
    imported_at timestamp(0) without time zone,
    rows_imported integer DEFAULT 0 NOT NULL,
    error_message text,
    metadata jsonb,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT screen_time_imports_pkey PRIMARY KEY (id),
    CONSTRAINT screen_time_imports_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX screen_time_imports_user_id_created_at_index
    ON public.screen_time_imports (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144741_create_screen_time_entries_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.screen_time_entries (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    screen_time_import_id bigint,
    recorded_date date NOT NULL,
    total_duration_minutes integer NOT NULL,
    source_type varchar(255) DEFAULT 'manual' NOT NULL,
    notes text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT screen_time_entries_pkey PRIMARY KEY (id),
    CONSTRAINT screen_time_entries_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE,
    CONSTRAINT screen_time_entries_screen_time_import_id_foreign
        FOREIGN KEY (screen_time_import_id) REFERENCES public.screen_time_imports (id) ON DELETE SET NULL
);

CREATE INDEX screen_time_entries_user_id_recorded_date_index
    ON public.screen_time_entries (user_id, recorded_date);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144742_create_screen_time_app_usages_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.screen_time_app_usages (
    id bigserial NOT NULL,
    screen_time_entry_id bigint NOT NULL,
    app_name varchar(255) NOT NULL,
    category varchar(255),
    duration_minutes integer NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT screen_time_app_usages_pkey PRIMARY KEY (id),
    CONSTRAINT screen_time_app_usages_screen_time_entry_id_foreign
        FOREIGN KEY (screen_time_entry_id) REFERENCES public.screen_time_entries (id) ON DELETE CASCADE
);

CREATE INDEX screen_time_app_usages_category_index
    ON public.screen_time_app_usages (category);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144743_create_ai_conversations_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.ai_conversations (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    title varchar(255),
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ai_conversations_pkey PRIMARY KEY (id),
    CONSTRAINT ai_conversations_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX ai_conversations_user_id_updated_at_index
    ON public.ai_conversations (user_id, updated_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144744_create_ai_messages_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.ai_messages (
    id bigserial NOT NULL,
    conversation_id bigint NOT NULL,
    role varchar(255) NOT NULL,
    content text NOT NULL,
    metadata jsonb,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT ai_messages_pkey PRIMARY KEY (id),
    CONSTRAINT ai_messages_conversation_id_foreign
        FOREIGN KEY (conversation_id) REFERENCES public.ai_conversations (id) ON DELETE CASCADE
);

CREATE INDEX ai_messages_conversation_id_created_at_index
    ON public.ai_messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_144908_create_daily_check_ins_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.daily_check_ins (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    check_in_date date NOT NULL,
    mood_score smallint,
    energy_level smallint,
    focus_level smallint,
    mood_label varchar(255),
    notes text,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT daily_check_ins_pkey PRIMARY KEY (id),
    CONSTRAINT daily_check_ins_user_id_check_in_date_unique UNIQUE (user_id, check_in_date),
    CONSTRAINT daily_check_ins_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_10_145929_create_user_data_consents_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.user_data_consents (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    data_category varchar(255) NOT NULL,
    is_allowed boolean DEFAULT false NOT NULL,
    consent_version varchar(255),
    consented_at timestamp(0) without time zone,
    revoked_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT user_data_consents_pkey PRIMARY KEY (id),
    CONSTRAINT user_data_consents_user_id_data_category_unique UNIQUE (user_id, data_category),
    CONSTRAINT user_data_consents_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_11_160000_add_planner_columns_to_tasks_table
-- ---------------------------------------------------------------------------

ALTER TABLE public.tasks ADD COLUMN category varchar(255) DEFAULT 'other' NOT NULL;
ALTER TABLE public.tasks ADD COLUMN scheduled_start_at timestamp(0) without time zone;

CREATE INDEX tasks_user_id_category_index ON public.tasks (user_id, category);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_11_160100_add_source_idempotency_to_points_transactions_table
-- ---------------------------------------------------------------------------

ALTER TABLE public.points_transactions
    ADD CONSTRAINT points_transactions_source_unique
    UNIQUE (user_id, source_type, source_id, transaction_type);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_12_000000_add_unique_daily_index_to_screen_time_entries_table
-- ---------------------------------------------------------------------------

ALTER TABLE public.screen_time_entries
    ADD CONSTRAINT screen_time_entries_user_date_unique
    UNIQUE (user_id, recorded_date);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_12_100000_add_target_and_duration_to_user_challenges_table
-- ---------------------------------------------------------------------------

ALTER TABLE public.user_challenges ADD COLUMN target_sessions integer;
ALTER TABLE public.user_challenges ADD COLUMN duration_minutes integer;

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_12_154010_create_notifications_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.notifications (
    id uuid NOT NULL,
    type varchar(255) NOT NULL,
    notifiable_type varchar(255) NOT NULL,
    notifiable_id bigint NOT NULL,
    data text NOT NULL,
    read_at timestamp(0) without time zone,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT notifications_pkey PRIMARY KEY (id)
);

CREATE INDEX notifications_notifiable_type_notifiable_id_index
    ON public.notifications (notifiable_type, notifiable_id);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_15_000000_create_push_subscriptions_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.push_subscriptions (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    endpoint_hash character(64) NOT NULL,
    endpoint text NOT NULL,
    public_key varchar(255),
    auth_token varchar(255),
    content_encoding varchar(20) DEFAULT 'aes128gcm' NOT NULL,
    user_agent varchar(255),
    last_used_at timestamp(0) without time zone,
    last_failure_at timestamp(0) without time zone,
    failure_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id),
    CONSTRAINT push_subscriptions_endpoint_hash_unique UNIQUE (endpoint_hash),
    CONSTRAINT push_subscriptions_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX push_subscriptions_user_id_created_at_index
    ON public.push_subscriptions (user_id, created_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_15_100000_create_reminder_deliveries_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.reminder_deliveries (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    reminder_type varchar(40) NOT NULL,
    reference_type varchar(40),
    reference_id bigint,
    scheduled_for timestamp(0) without time zone,
    sent_at timestamp(0) without time zone,
    deduplication_key varchar(191) NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT reminder_deliveries_pkey PRIMARY KEY (id),
    CONSTRAINT reminder_deliveries_user_id_deduplication_key_unique
        UNIQUE (user_id, deduplication_key),
    CONSTRAINT reminder_deliveries_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX reminder_deliveries_user_id_sent_at_index
    ON public.reminder_deliveries (user_id, sent_at);
CREATE INDEX reminder_deliveries_user_id_reminder_type_sent_at_index
    ON public.reminder_deliveries (user_id, reminder_type, sent_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_16_000000_create_screen_time_activity_chunks_table
-- ---------------------------------------------------------------------------

CREATE TABLE public.screen_time_activity_chunks (
    id bigserial NOT NULL,
    user_id bigint NOT NULL,
    chunk_uuid uuid NOT NULL,
    started_at timestamp(0) without time zone NOT NULL,
    ended_at timestamp(0) without time zone NOT NULL,
    duration_seconds integer NOT NULL,
    timezone varchar(64) NOT NULL,
    recorded_date date NOT NULL,
    reason varchar(20) NOT NULL,
    created_at timestamp(0) without time zone,
    updated_at timestamp(0) without time zone,
    CONSTRAINT screen_time_activity_chunks_pkey PRIMARY KEY (id),
    CONSTRAINT screen_time_activity_user_chunk_unique UNIQUE (user_id, chunk_uuid),
    CONSTRAINT screen_time_activity_chunks_user_id_foreign
        FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
);

CREATE INDEX screen_time_activity_chunks_user_id_recorded_date_index
    ON public.screen_time_activity_chunks (user_id, recorded_date);
CREATE INDEX screen_time_activity_chunks_user_id_started_at_index
    ON public.screen_time_activity_chunks (user_id, started_at);

-- ---------------------------------------------------------------------------
-- Migration: 2026_12_17_000000_add_avatar_path_to_users_table
-- ---------------------------------------------------------------------------

ALTER TABLE public.users ADD COLUMN avatar_path varchar(255);

-- ---------------------------------------------------------------------------
-- Laravel migration records — exactly one row per migration file
-- Batches match `php artisan migrate:status` in the project.
-- ---------------------------------------------------------------------------

INSERT INTO public.migrations (migration, batch) VALUES
    ('0001_01_01_000000_create_users_table', 1),
    ('0001_01_01_000001_create_cache_table', 1),
    ('0001_01_01_000002_create_jobs_table', 1),
    ('2024_01_01_000000_create_passkeys_table', 1),
    ('2025_08_14_170933_add_two_factor_columns_to_users_table', 1),
    ('2026_12_09_231501_create_user_preferences_table', 2),
    ('2026_12_10_144731_create_tasks_table', 3),
    ('2026_12_10_144732_create_activities_table', 3),
    ('2026_12_10_144733_create_recommendations_table', 3),
    ('2026_12_10_144734_create_recommendation_logs_table', 3),
    ('2026_12_10_144735_create_challenges_table', 3),
    ('2026_12_10_144736_create_user_challenges_table', 3),
    ('2026_12_10_144737_create_user_gardens_table', 3),
    ('2026_12_10_144738_create_garden_items_table', 3),
    ('2026_12_10_144739_create_points_transactions_table', 3),
    ('2026_12_10_144740_create_screen_time_imports_table', 3),
    ('2026_12_10_144741_create_screen_time_entries_table', 3),
    ('2026_12_10_144742_create_screen_time_app_usages_table', 3),
    ('2026_12_10_144743_create_ai_conversations_table', 3),
    ('2026_12_10_144744_create_ai_messages_table', 3),
    ('2026_12_10_144908_create_daily_check_ins_table', 3),
    ('2026_12_10_145929_create_user_data_consents_table', 3),
    ('2026_12_11_160000_add_planner_columns_to_tasks_table', 4),
    ('2026_12_11_160100_add_source_idempotency_to_points_transactions_table', 4),
    ('2026_12_12_000000_add_unique_daily_index_to_screen_time_entries_table', 5),
    ('2026_12_12_100000_add_target_and_duration_to_user_challenges_table', 6),
    ('2026_12_12_154010_create_notifications_table', 7),
    ('2026_12_15_000000_create_push_subscriptions_table', 8),
    ('2026_12_15_100000_create_reminder_deliveries_table', 9),
    ('2026_12_16_000000_create_screen_time_activity_chunks_table', 9),
    ('2026_12_17_000000_add_avatar_path_to_users_table', 10);

COMMIT;
