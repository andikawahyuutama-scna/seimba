<?php

namespace App\Services;

use App\Models\ScreenTimeActivityChunk;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

class ScreenTimeActivityService
{
    public function __construct(private readonly PreferenceService $preferences) {}

    /**
     * Persist one browser activity chunk idempotently.
     *
     * The database unique index on (user_id, chunk_uuid) is the primary guard.
     * A repeated delivery returns the existing row with duplicate=true instead
     * of adding duration again.
     *
     * @param  array<string, mixed>  $data
     * @return array{chunk: ScreenTimeActivityChunk, duplicate: bool}
     */
    public function record(User $user, array $data): array
    {
        $chunkUuid = (string) $data['chunk_uuid'];

        $existing = $user->screenTimeActivityChunks()
            ->where('chunk_uuid', $chunkUuid)
            ->first();

        if ($existing !== null) {
            return ['chunk' => $existing, 'duplicate' => true];
        }

        $timezone = $this->timezoneFor($user);
        $startedAt = CarbonImmutable::parse((string) $data['started_at']);
        $endedAt = CarbonImmutable::parse((string) $data['ended_at']);

        // Dates are derived from the activity start in the user's timezone,
        // never from the date the request happens to arrive (or a client date).
        $recordedDate = $startedAt->copy()->setTimezone($timezone)->toDateString();

        $appTimezone = (string) config('app.timezone', 'Asia/Jakarta');

        try {
            $chunk = DB::transaction(function () use (
                $user,
                $data,
                $chunkUuid,
                $startedAt,
                $endedAt,
                $timezone,
                $recordedDate,
                $appTimezone,
            ): ScreenTimeActivityChunk {
                return $user->screenTimeActivityChunks()->create([
                    'chunk_uuid' => $chunkUuid,
                    'started_at' => $startedAt->setTimezone($appTimezone),
                    'ended_at' => $endedAt->setTimezone($appTimezone),
                    'duration_seconds' => (int) $data['duration_seconds'],
                    'timezone' => $timezone,
                    'recorded_date' => $recordedDate,
                    'reason' => (string) $data['reason'],
                ]);
            });

            return ['chunk' => $chunk, 'duplicate' => false];
        } catch (QueryException $exception) {
            // Another request may have inserted the same chunk concurrently.
            $existing = $user->screenTimeActivityChunks()
                ->where('chunk_uuid', $chunkUuid)
                ->first();

            if ($existing !== null) {
                return ['chunk' => $existing, 'duplicate' => true];
            }

            throw $exception;
        }
    }

    public function timezoneFor(User $user): string
    {
        $timezone = $this->preferences->timezoneFor($user);

        if (in_array($timezone, timezone_identifiers_list(), true)) {
            return $timezone;
        }

        $fallback = (string) config('app.timezone', 'Asia/Jakarta');

        return in_array($fallback, timezone_identifiers_list(), true)
            ? $fallback
            : 'UTC';
    }
}
