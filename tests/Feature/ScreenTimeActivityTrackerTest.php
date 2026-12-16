<?php

namespace Tests\Feature;

use App\Models\ScreenTimeActivityChunk;
use App\Models\ScreenTimeEntry;
use App\Models\ScreenTimeImport;
use App\Models\User;
use App\Models\UserPreference;
use App\Services\ScreenTimeActivityService;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

class ScreenTimeActivityTrackerTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        $endedAt = now()->subSecond();
        $startedAt = $endedAt->copy()->subSeconds(15);

        return array_merge([
            'chunk_uuid' => (string) Str::uuid(),
            'started_at' => $startedAt->toIso8601String(),
            'ended_at' => $endedAt->toIso8601String(),
            'duration_seconds' => 15,
            'timezone' => 'Asia/Jakarta',
            'reason' => 'checkpoint',
        ], $overrides);
    }

    public function test_guests_cannot_submit_screen_time_activity(): void
    {
        $this->postJson(route('screen-time.activity'), $this->payload())
            ->assertUnauthorized();

        $this->post(route('screen-time.activity'), $this->payload())
            ->assertUnauthorized();

        $this->assertSame(0, ScreenTimeActivityChunk::query()->count());
    }

    public function test_unverified_users_cannot_submit_screen_time_activity(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload())
            ->assertForbidden();

        $this->assertSame(0, ScreenTimeActivityChunk::query()->count());
    }

    public function test_authenticated_user_can_store_an_activity_chunk_in_seconds(): void
    {
        $user = User::factory()->create();
        $payload = $this->payload(['duration_seconds' => 7]);

        $response = $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $payload);

        $response->assertCreated()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('duplicate', false)
            ->assertJsonPath('chunk.chunk_uuid', $payload['chunk_uuid'])
            ->assertJsonPath('chunk.duration_seconds', 7);

        $this->assertDatabaseHas('screen_time_activity_chunks', [
            'user_id' => $user->id,
            'chunk_uuid' => $payload['chunk_uuid'],
            'duration_seconds' => 7,
            'reason' => 'checkpoint',
        ]);
    }

    public function test_payload_cannot_spoof_user_id(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'user_id' => $other->id,
            ]))
            ->assertCreated();

        $this->assertDatabaseHas('screen_time_activity_chunks', [
            'user_id' => $user->id,
        ]);
        $this->assertSame(0, $other->screenTimeActivityChunks()->count());
    }

    public function test_same_chunk_uuid_is_idempotent_and_does_not_add_duration_twice(): void
    {
        $user = User::factory()->create();
        $payload = $this->payload(['duration_seconds' => 12]);

        $first = $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $payload);
        $first->assertCreated()
            ->assertJsonPath('duplicate', false);

        $second = $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $payload);
        $second->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('duplicate', true)
            ->assertJsonPath('chunk.chunk_uuid', $payload['chunk_uuid']);

        $this->assertSame(1, ScreenTimeActivityChunk::query()->count());
        $this->assertSame(
            12,
            (int) ScreenTimeActivityChunk::query()->sum('duration_seconds'),
        );
    }

    public function test_another_user_cannot_read_or_overwrite_existing_chunk_with_same_uuid(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $payload = $this->payload(['duration_seconds' => 20]);

        $this->actingAs($owner)
            ->postJson(route('screen-time.activity'), $payload)
            ->assertCreated();

        $this->actingAs($other)
            ->postJson(route('screen-time.activity'), $payload)
            ->assertCreated()
            ->assertJsonPath('duplicate', false);

        $ownerChunk = $owner->screenTimeActivityChunks()->sole();
        $otherChunk = $other->screenTimeActivityChunks()->sole();

        $this->assertNotSame($ownerChunk->id, $otherChunk->id);
        $this->assertSame(20, $ownerChunk->duration_seconds);
        $this->assertSame(20, $otherChunk->duration_seconds);
    }

    public function test_invalid_durations_are_rejected(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'duration_seconds' => 0,
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('duration_seconds');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'duration_seconds' => -5,
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('duration_seconds');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'duration_seconds' => 301,
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('duration_seconds');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'duration_seconds' => '15',
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('duration_seconds');

        $sameTime = now()->subSecond()->toIso8601String();
        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'started_at' => $sameTime,
                'ended_at' => $sameTime,
                'duration_seconds' => 300,
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('duration_seconds');

        $this->assertSame(0, ScreenTimeActivityChunk::query()->count());
    }

    public function test_dates_and_timezone_are_validated(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'started_at' => 'not-a-date',
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('started_at');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'ended_at' => now()->subDay()->toIso8601String(),
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('ended_at');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'timezone' => 'Not/A_Timezone',
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('timezone');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'started_at' => now()->subDays(31)->toIso8601String(),
                'ended_at' => now()->subDays(31)->addSeconds(15)->toIso8601String(),
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('started_at');

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload([
                'started_at' => now()->addHour()->toIso8601String(),
                'ended_at' => now()->addHour()->addSeconds(15)->toIso8601String(),
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('ended_at');

        $this->assertSame(0, ScreenTimeActivityChunk::query()->count());
    }

    public function test_previous_day_activity_is_not_attributed_to_the_request_date(): void
    {
        $user = User::factory()->create();
        $startedAt = now()->subDay()->setTime(12, 0, 0);
        $endedAt = $startedAt->copy()->addSeconds(15);

        $response = $this->actingAs($user)->postJson(route('screen-time.activity'), [
            'chunk_uuid' => (string) Str::uuid(),
            'started_at' => $startedAt->toIso8601String(),
            'ended_at' => $endedAt->toIso8601String(),
            'duration_seconds' => 15,
            'timezone' => 'Asia/Jakarta',
            'reason' => 'pagehide',
        ]);

        $response->assertCreated()
            ->assertJsonPath(
                'chunk.recorded_date',
                $startedAt->copy()->setTimezone('Asia/Jakarta')->toDateString(),
            );
    }

    public function test_recorded_date_uses_user_timezone_preference(): void
    {
        $user = User::factory()->create();
        UserPreference::factory()->for($user)->create([
            'preferences' => [
                'timezone' => 'America/New_York',
            ],
        ]);

        $startedAt = Carbon::now('UTC')->subMinutes(30);
        $endedAt = $startedAt->copy()->addSeconds(15);

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), [
                'chunk_uuid' => (string) Str::uuid(),
                'started_at' => $startedAt->toIso8601String(),
                'ended_at' => $endedAt->toIso8601String(),
                'duration_seconds' => 15,
                'timezone' => 'UTC',
                'reason' => 'checkpoint',
            ])
            ->assertCreated()
            ->assertJsonPath(
                'chunk.recorded_date',
                $startedAt->copy()->setTimezone('America/New_York')->toDateString(),
            )->assertJsonPath('chunk.timezone', 'America/New_York');
    }

    public function test_rate_limit_is_enforced_per_authenticated_user(): void
    {
        $user = User::factory()->create();
        $payload = $this->payload();

        for ($i = 0; $i < 120; $i++) {
            $response = $this->actingAs($user)
                ->postJson(route('screen-time.activity'), $payload);
            $this->assertLessThan(429, $response->getStatusCode());
        }

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $payload)
            ->assertStatus(429);
    }

    public function test_manual_screen_time_and_import_data_are_not_modified(): void
    {
        $user = User::factory()->create();

        $entry = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 180,
            'notes' => 'Input manual',
            'source_type' => 'manual',
        ]);
        $entry->appUsages()->create([
            'app_name' => 'Instagram',
            'category' => 'social_media',
            'duration_minutes' => 45,
        ]);

        $import = ScreenTimeImport::query()->create([
            'user_id' => $user->id,
            'source_type' => 'csv',
            'status' => 'completed',
            'original_filename' => 'screen-time.csv',
            'rows_imported' => 1,
        ]);

        $this->actingAs($user)
            ->postJson(route('screen-time.activity'), $this->payload())
            ->assertCreated();

        $this->assertSame(1, ScreenTimeEntry::query()->count());
        $entry->refresh();
        $this->assertSame(180, $entry->total_duration_minutes);
        $this->assertSame('Input manual', $entry->notes);
        $this->assertSame('manual', $entry->source_type);
        $this->assertSame(1, $entry->appUsages()->count());
        $this->assertSame(45, (int) $entry->appUsages()->sum('duration_minutes'));
        $this->assertDatabaseHas('screen_time_imports', [
            'id' => $import->id,
            'rows_imported' => 1,
            'status' => 'completed',
        ]);
        $this->assertSame(1, ScreenTimeActivityChunk::query()->count());
    }

    public function test_database_unique_constraint_prevents_duplicate_rows(): void
    {
        $user = User::factory()->create();
        $uuid = (string) Str::uuid();
        $data = [
            'user_id' => $user->id,
            'chunk_uuid' => $uuid,
            'started_at' => now()->subSeconds(15),
            'ended_at' => now(),
            'duration_seconds' => 15,
            'timezone' => 'Asia/Jakarta',
            'recorded_date' => today()->toDateString(),
            'reason' => 'checkpoint',
        ];

        ScreenTimeActivityChunk::query()->create($data);

        $this->expectException(QueryException::class);
        ScreenTimeActivityChunk::query()->create($data);
    }

    public function test_service_returns_existing_chunk_on_duplicate_without_adding_duration(): void
    {
        $user = User::factory()->create();
        $payload = $this->payload(['duration_seconds' => 9]);
        $service = app(ScreenTimeActivityService::class);

        $first = $service->record($user, $payload);
        $second = $service->record($user, $payload);

        $this->assertFalse($first['duplicate']);
        $this->assertTrue($second['duplicate']);
        $this->assertSame($first['chunk']->id, $second['chunk']->id);
        $this->assertSame(1, $user->screenTimeActivityChunks()->count());
        $this->assertSame(9, (int) $user->screenTimeActivityChunks()->sum('duration_seconds'));
    }

    public function test_old_beacon_route_is_no_longer_available(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->postJson('/screen-time/beacon', [
                'recorded_date' => today()->toDateString(),
                'active_seconds' => 60,
            ]);

        $this->assertContains($response->getStatusCode(), [404, 405]);
    }
}
