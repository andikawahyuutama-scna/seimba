<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\User;
use App\Models\UserChallenge;
use App\Services\ChallengeService;
use Database\Seeders\ChallengeSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ChallengeCatalogSeederTest extends TestCase
{
    use RefreshDatabase;

    private const EXPECTED_TITLES = [
        'Take a Short Break',
        'Read for 15 Minutes',
        'Outdoor Activity',
        'Focus Session',
        'Notification-Free Time',
        'No-Screen Before Bed',
    ];

    public function test_seeder_creates_exactly_six_active_official_challenges(): void
    {
        $this->seed(ChallengeSeeder::class);

        $challenges = Challenge::query()->orderBy('id')->get();

        $this->assertCount(6, $challenges);
        $this->assertSame(self::EXPECTED_TITLES, $challenges->pluck('title')->all());
        $this->assertSame(ChallengeSeeder::OFFICIAL_TITLES, self::EXPECTED_TITLES);

        foreach ($challenges as $challenge) {
            $this->assertTrue($challenge->is_active);
            $this->assertNull($challenge->starts_at);
            $this->assertNull($challenge->ends_at);
            $this->assertNotEmpty($challenge->description);
            $this->assertNotEmpty($challenge->category);
            $this->assertContains($challenge->difficulty, ['easy', 'medium', 'hard']);
            $this->assertGreaterThan(0, $challenge->target_value);
            $this->assertSame('session', $challenge->target_unit);
            $this->assertGreaterThan(0, $challenge->points_reward);
        }
    }

    public function test_running_the_seeder_twice_keeps_six_records_and_the_same_ids(): void
    {
        $this->seed(ChallengeSeeder::class);
        $idsBefore = Challenge::query()->orderBy('id')->pluck('id')->all();

        $this->seed(ChallengeSeeder::class);
        $idsAfter = Challenge::query()->orderBy('id')->pluck('id')->all();

        $this->assertCount(6, $idsAfter);
        $this->assertSame($idsBefore, $idsAfter);
        $this->assertSame(self::EXPECTED_TITLES, Challenge::query()->orderBy('id')->pluck('title')->all());
    }

    public function test_rerunning_seeder_preserves_user_challenge_progress_and_repairs_catalog_availability(): void
    {
        $this->seed(ChallengeSeeder::class);

        $challenge = Challenge::query()->where('title', 'Focus Session')->firstOrFail();
        $challengeId = $challenge->id;
        $challenge->update([
            'is_active' => false,
            'starts_at' => now()->addDay(),
            'ends_at' => now()->subDay(),
        ]);

        $user = User::factory()->create();
        $participation = UserChallenge::query()->create([
            'user_id' => $user->id,
            'challenge_id' => $challengeId,
            'status' => 'in_progress',
            'progress_value' => 2,
            'target_sessions' => 3,
            'duration_minutes' => 15,
            'started_at' => now()->subHour(),
        ]);

        $this->seed(ChallengeSeeder::class);

        $repaired = Challenge::query()->findOrFail($challengeId);
        $this->assertSame('Focus Session', $repaired->title);
        $this->assertTrue($repaired->is_active);
        $this->assertNull($repaired->starts_at);
        $this->assertNull($repaired->ends_at);
        $this->assertCount(6, Challenge::query()->get());

        $participation->refresh();
        $this->assertSame($user->id, $participation->user_id);
        $this->assertSame($challengeId, $participation->challenge_id);
        $this->assertSame('in_progress', $participation->status);
        $this->assertSame(2, $participation->progress_value);
        $this->assertSame(3, $participation->target_sessions);
        $this->assertSame(15, $participation->duration_minutes);
        $this->assertSame(1, UserChallenge::query()->count());
    }

    public function test_challenge_service_returns_six_challenges_with_isolated_progress_per_user(): void
    {
        $this->seed(ChallengeSeeder::class);

        $owner = User::factory()->create();
        $other = User::factory()->create();
        $service = app(ChallengeService::class);

        $catalog = $service->pageData($other);
        $this->assertSame(6, $catalog['totalCount']);
        $this->assertSame(self::EXPECTED_TITLES, array_column($catalog['challenges'], 'title'));

        $focus = Challenge::query()->where('title', 'Focus Session')->firstOrFail();
        $participation = $service->start($owner, $focus);
        $service->recordProgress($participation);
        $service->recordProgress($participation);

        $ownerData = $service->pageData($owner);
        $otherData = $service->pageData($other);

        $this->assertSame(6, $ownerData['totalCount']);
        $this->assertSame(6, $otherData['totalCount']);
        $this->assertSame(self::EXPECTED_TITLES, array_column($ownerData['challenges'], 'title'));
        $this->assertSame(self::EXPECTED_TITLES, array_column($otherData['challenges'], 'title'));

        $ownerFocus = collect($ownerData['challenges'])->firstWhere('title', 'Focus Session');
        $otherFocus = collect($otherData['challenges'])->firstWhere('title', 'Focus Session');

        $this->assertNotNull($ownerFocus['userChallengeId']);
        $this->assertTrue($ownerFocus['started']);
        $this->assertSame(2, $ownerFocus['completedSessions']);
        $this->assertCount(1, $ownerData['history']);
        $this->assertSame('Focus Session', $ownerData['history'][0]['challengeTitle']);

        $this->assertNull($otherFocus['userChallengeId']);
        $this->assertFalse($otherFocus['started']);
        $this->assertSame(0, $otherFocus['completedSessions']);
        $this->assertSame([], $otherData['history']);
    }
}
