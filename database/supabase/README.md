# SEIMBA — Supabase PostgreSQL Schema

File `schema.sql` adalah schema PostgreSQL lengkap untuk aplikasi SEIMBA,
disusun dari seluruh **31 file migration** di `database/migrations`. File ini
ditujukan untuk dijalankan manual sekali pada project Supabase yang masih bersih
melalui **Supabase Dashboard → SQL Editor**.

Isi schema:

- 30 tabel aplikasi di schema `public`.
- 1 tabel `migrations` milik Laravel.
- 23 foreign key, 13 unique constraint, dan 26 index tambahan di luar
  primary key/unique constraint.
- 31 baris `migrations` dengan batch yang sama dengan hasil
  `php artisan migrate:status` project ini (batch 1–10).

Tidak ada data pengguna lokal, password, API key, VAPID private key, atau
credential lain di dalam file SQL. Script juga tidak menyentuh schema sistem
Supabase seperti `auth`, `storage`, atau `extensions`.

## 1. Sebelum menjalankan

Gunakan project Supabase baru/bersih untuk hasil yang paling aman, atau pastikan
schema `public` belum memiliki tabel aplikasi SEIMBA.

1. Buat backup database jika target sudah berisi data.
2. Jangan menjalankan script ini pada database produksi yang sudah memiliki
   tabel SEIMBA dengan struktur berbeda.
3. Pastikan Anda memakai project Supabase yang benar.
4. Jangan menaruh connection string, password database, service-role key, atau
   secret lain di dalam file SQL maupun repository.

`schema.sql` membungkus semua operasi dalam satu transaksi. Jika salah satu
statement gagal, PostgreSQL akan membatalkan seluruh transaksi dan tidak
meninggalkan schema setengah jadi. Script tidak memuat operasi destruktif.

## 2. Cara menjalankan melalui Supabase SQL Editor

1. Buka **Supabase Dashboard** → pilih project → **SQL Editor**.
2. Klik **New query**.
3. Buka file `database/supabase/schema.sql` dari repository.
4. Salin **seluruh isi file**, tempel ke SQL Editor.
5. Klik **Run** satu kali. Jangan menjalankan per bagian.
6. Periksa hasil di panel bawah. Hasil akhir yang diharapkan adalah:
    - pembuatan tabel dan index berhasil;
    - `INSERT 0 31` untuk tabel `migrations`;
    - `COMMIT`.
7. Setelah sukses, atur environment backend di Render (jangan mengubah `.env`
   lokal dari proses ini):
    - `DB_CONNECTION=pgsql`
    - `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` dari
      Supabase (simpan sebagai secret Render).
    - `DB_SSLMODE=require` bila koneksi Supabase mensyaratkannya.
8. Deploy/restart service backend Render.
9. Jalankan verifikasi di bawah. `php artisan migrate --force` seharusnya
   menghasilkan **Nothing to migrate** karena 31 migration sudah tercatat.

## 3. Urutan eksekusi yang disarankan

1. Backup/validasi target.
2. Jalankan `schema.sql` sekali di SQL Editor.
3. Jalankan query verifikasi tabel, constraint, dan migration.
4. Konfigurasikan environment Render ke Supabase.
5. Deploy/restart backend.
6. Jalankan `php artisan migrate:status` dan `php artisan migrate --force`.
7. Lakukan smoke test login, dashboard, Screen Time, task planner, dan fitur
   utama lain.
8. Jika nanti ada migration Laravel baru, biarkan Laravel menjalankannya dengan
   batch berikutnya. Jangan mengubah baris migration lama secara manual.
   Untuk database produksi yang sudah berjalan dengan schema lama, jangan
   menjalankan ulang seluruh `schema.sql`; jalankan `php artisan migrate --force`
   atau terapkan statement `ALTER TABLE` incremental beserta baris `migrations`
   untuk `2026_12_17_000000_add_avatar_path_to_users_table`.

## 4. Verifikasi tabel dan constraint

Jalankan di SQL Editor setelah `schema.sql` sukses.

### 4.1 Jumlah tabel

```sql
SELECT count(*) AS total_tables
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';
```

Hasil yang diharapkan: **31** tabel, terdiri dari 30 tabel aplikasi dan tabel
`migrations`.

Daftar tabel:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY table_name;
```

Tabel aplikasi yang harus ada:

`activities`, `ai_conversations`, `ai_messages`, `cache`, `cache_locks`,
`challenges`, `daily_check_ins`, `failed_jobs`, `garden_items`, `job_batches`,
`jobs`, `migrations`, `notifications`, `passkeys`, `password_reset_tokens`,
`points_transactions`, `push_subscriptions`, `recommendation_logs`,
`recommendations`, `reminder_deliveries`, `screen_time_activity_chunks`,
`screen_time_app_usages`, `screen_time_entries`, `screen_time_imports`,
`sessions`, `tasks`, `user_challenges`, `user_data_consents`, `user_gardens`,
`user_preferences`, `users`.

### 4.2 Jumlah foreign key, unique constraint, dan index

```sql
SELECT constraint_type, count(*) AS total
FROM information_schema.table_constraints
WHERE constraint_schema = 'public'
GROUP BY constraint_type
ORDER BY constraint_type;

SELECT count(*) AS total_indexes
FROM pg_indexes
WHERE schemaname = 'public';
```

Hasil yang diharapkan:

- foreign key: **23**
- unique constraint: **13**
- total index di schema `public`: **70** (termasuk primary key, unique
  constraint, dan index tambahan)

### 4.3 Detail foreign key

Query ini menampilkan relasi beserta aksi `ON DELETE`:

```sql
SELECT
    tc.table_name,
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS foreign_table,
    ccu.column_name AS foreign_column,
    rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON kcu.constraint_name = tc.constraint_name
 AND kcu.constraint_schema = tc.constraint_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
 AND ccu.constraint_schema = tc.constraint_schema
JOIN information_schema.referential_constraints AS rc
  ON rc.constraint_name = tc.constraint_name
 AND rc.constraint_schema = tc.constraint_schema
WHERE tc.constraint_schema = 'public'
  AND tc.constraint_type = 'FOREIGN KEY'
ORDER BY tc.table_name, tc.constraint_name;
```

Relasi penting yang harus terlihat antara lain:

- `activities.task_id → tasks.id` dengan `ON DELETE SET NULL`.
- `screen_time_entries.screen_time_import_id → screen_time_imports.id` dengan
  `ON DELETE SET NULL`.
- `screen_time_app_usages.screen_time_entry_id → screen_time_entries.id`
  dengan `ON DELETE CASCADE`.
- `ai_messages.conversation_id → ai_conversations.id` dengan
  `ON DELETE CASCADE`.
- `recommendation_logs.recommendation_id → recommendations.id` dengan
  `ON DELETE SET NULL`.
- Semua `user_id` mengarah ke `public.users.id` dengan `ON DELETE CASCADE`.

### 4.4 Constraint unik penting

```sql
SELECT table_name, constraint_name, string_agg(column_name, ', ' ORDER BY ordinal_position) AS columns
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON kcu.constraint_name = tc.constraint_name
 AND kcu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_schema = 'public'
  AND tc.constraint_type = 'UNIQUE'
GROUP BY table_name, constraint_name
ORDER BY table_name, constraint_name;
```

Constraint yang perlu dipastikan ada:

- `users_email_unique`
- `passkeys_credential_id_unique`
- `failed_jobs_uuid_unique`
- `user_preferences_user_id_unique`
- `user_gardens_user_id_unique`
- `user_challenges_user_id_challenge_id_unique`
- `daily_check_ins_user_id_check_in_date_unique`
- `user_data_consents_user_id_data_category_unique`
- `points_transactions_source_unique`
- `screen_time_entries_user_date_unique`
- `push_subscriptions_endpoint_hash_unique`
- `reminder_deliveries_user_id_deduplication_key_unique`
- `screen_time_activity_user_chunk_unique`

## 5. Verifikasi catatan migration Laravel

`schema.sql` mencatat 31 migration tepat satu kali.

### 5.1 Jumlah dan duplikasi

```sql
SELECT
    count(*) AS total_migrations,
    count(DISTINCT migration) AS unique_migrations
FROM public.migrations;

SELECT migration, count(*) AS duplicate_count
FROM public.migrations
GROUP BY migration
HAVING count(*) > 1;
```

Hasil yang diharapkan:

- `total_migrations = 31`
- `unique_migrations = 31`
- query duplikasi mengembalikan **0 baris**.

### 5.2 Distribusi batch

```sql
SELECT batch, count(*) AS total
FROM public.migrations
GROUP BY batch
ORDER BY batch;
```

Hasil yang diharapkan:

| Batch | Jumlah migration |
| ----- | ---------------- |
| 1     | 5                |
| 2     | 1                |
| 3     | 16               |
| 4     | 2                |
| 5     | 1                |
| 6     | 1                |
| 7     | 1                |
| 8     | 1                |
| 9     | 2                |
| 10    | 1                |

Batch ini berasal dari `php artisan migrate:status` project dan tidak boleh
diubah secara manual.

### 5.3 Verifikasi dari sisi Laravel

Setelah environment Render mengarah ke Supabase:

```bash
php artisan migrate:status
php artisan migrate --force
```

Hasil yang diharapkan:

- seluruh 31 migration berstatus `Ran` dengan batch 1–10;
- `migrate --force` menghasilkan **Nothing to migrate**;
- tidak ada migration lama yang dijalankan ulang.

### 5.4 Mencocokkan dengan file migration

Di server/CI yang memiliki repository:

```bash
ls -1 database/migrations/*.php | wc -l
```

Hasil harus **31**. Daftar nama di tabel `migrations` juga harus sama persis
dengan nama file migration tanpa ekstensi `.php`.

## 6. Risiko dan langkah pemulihan jika SQL gagal

### Risiko utama

- **Target bukan database bersih.** Jika tabel `public` dengan nama sama sudah
  ada, script akan gagal. Ini disengaja agar tidak menimpa schema yang ada.
- **Koneksi terputus saat eksekusi.** Karena memakai satu transaksi, koneksi
  yang terputus akan membatalkan transaksi yang belum `COMMIT`.
- **Batas waktu SQL Editor.** Schema ini kecil dan biasanya selesai dalam
  hitungan detik, tetapi timeout akan membatalkan transaksi.
- **Schema publik terekspos melalui Supabase Data API.** Script ini mengikuti
  schema migration Laravel dan tidak mengubah RLS/grant Supabase. Untuk
  produksi, batasi akses Data API ke schema `public` atau aktifkan RLS/policy
  sesuai kebutuhan, dan jangan pernah menaruh service-role key di frontend.
  Backend Render harus memakai kredensial database sebagai secret.
- **Perbedaan versi PostgreSQL.** Script memakai tipe standar PostgreSQL
  (`bigserial`, `json`, `jsonb`, `uuid`, `date`, `timestamp`) tanpa extension
  tambahan. Sudah divalidasi pada PostgreSQL 18.7 lokal; Supabase PostgreSQL
  yang lebih lama tetap kompatibel untuk tipe-tipe tersebut.

### Jika muncul error saat menjalankan

1. Baca pesan error pertama; biasanya berupa objek yang sudah ada, permission,
   atau kesalahan koneksi.
2. Jangan menjalankan sisa script secara terpisah.
3. Jika sesi SQL Editor masih berada di transaksi gagal, jalankan:

    ```sql
    ROLLBACK;
    ```

    Menutup SQL Editor juga akan mengakhiri sesi dan membatalkan transaksi yang
    belum commit.

4. Perbaiki penyebabnya. Jika target memang sudah memiliki schema lama, gunakan
   project Supabase baru atau pulihkan backup; jangan membersihkan schema secara
   manual di database produksi.
5. Setelah target dipastikan bersih, jalankan kembali **seluruh**
   `schema.sql` dari awal.

### Jika script sudah `COMMIT` tetapi ada masalah aplikasi

- Jangan mengedit baris `migrations` secara manual untuk “memaksa” status.
- Periksa log Laravel/Render terlebih dahulu.
- Jika schema perlu dikembalikan, gunakan backup Supabase atau point-in-time
  recovery sesuai kebijakan project.
- Rollback deployment aplikasi tidak otomatis menghapus tabel; koordinasikan
  pemulihan schema dengan backup, bukan dengan operasi destruktif manual.

## 7. Catatan audit

Schema SQL divalidasi pada cluster PostgreSQL lokal terpisah sebelum migration
`2026_12_17_000000_add_avatar_path_to_users_table` ditambahkan, bukan pada
database SEIMBA yang sedang digunakan:

- 30 file migration awal dibaca dan direplay sesuai urutan; hasil `schema.sql`
  identik dengan schema hasil migration Laravel (pg_dump schema-only, 1907 baris).
- 31 tabel, 23 foreign key, 13 unique constraint, dan 70 index tervalidasi.
- 30 migration records awal tervalidasi, tanpa duplikasi, dengan batch yang sama
  dengan database pengembangan.
- `php artisan migrate:status` dan `php artisan migrate --force` pada database
  validasi menampilkan seluruh migration `Ran` / **Nothing to migrate**.

Migration `avatar_path` berikutnya bersifat additive (`ALTER TABLE ... ADD COLUMN
avatar_path varchar(255)` nullable) dan diuji melalui suite PHPUnit SQLite.
Verifikasi ulang pada PostgreSQL perlu dilakukan saat menerapkannya ke project
Supabase melalui backup dan `php artisan migrate --force`.
