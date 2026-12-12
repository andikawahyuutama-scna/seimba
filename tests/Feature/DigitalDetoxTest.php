<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\PointsTransaction;
use App\Models\User;
use App\Models\UserChallenge;
use App\Services\PointsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DigitalDetoxTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('digital-detox'))->assertRedirect(route('login'));
    }

    public function test_index_lists_active_challenges_with_the_users_participation(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'title' => 'Take a Short Break',
            'is_active' => true,
            'target_value' => 3,
            'points_reward' => 20,
            'category' => 'break',
        ]);
        Challenge::factory()->create(['is_active' => false]);

        $participation = UserChallenge::factory()
            ->for($user)
            ->for($challenge)
            ->create([
                'status' => 'in_progress',
                'progress_value' => 1,
                'target_sessions' => 3,
                'duration_minutes' => 10,
            ]);

        $this->actingAs($user)
            ->get(route('digital-detox'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('digital-detox')
                ->has('challenges', 1)
                ->where('challenges.0.id', $challenge->id)
                ->where('challenges.0.userChallengeId', $participation->id)
                ->where('challenges.0.completedSessions', 1)
                ->where('challenges.0.targetSessions', 3)
                ->where('challenges.0.durationMinutes', 10)
                ->where('challenges.0.rewardPoints', 20)
                ->where('challenges.0.icon', 'cup')
                ->has('history', 0));
    }

    public function test_user_can_start_a_challenge_only_once(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create(['target_value' => 2]);

        $this->actingAs($user)
            ->post(route('digital-detox.start', $challenge))
            ->assertRedirect();

        $this->assertDatabaseHas('user_challenges', [
            'user_id' => $user->id,
            'challenge_id' => $challenge->id,
            'status' => 'in_progress',
            'progress_value' => 0,
        ]);

        $this->actingAs($user)
            ->post(route('digital-detox.start', $challenge))
            ->assertRedirect();

        $this->assertSame(1, UserChallenge::query()->count());
    }

    public function test_user_can_update_the_target_and_record_progress(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'target_value' => 3,
            'points_reward' => 60,
        ]);

        $this->actingAs($user)->post(route('digital-detox.start', $challenge));
        $participation = $user->userChallenges()->firstOrFail();

        $this->actingAs($user)
            ->patch(route('digital-detox.update', $participation), [
                'target_sessions' => 2,
                'duration_minutes' => 20,
            ])
            ->assertRedirect();

        $participation->refresh();
        $this->assertSame(2, $participation->target_sessions);
        $this->assertSame(20, $participation->duration_minutes);

        $this->actingAs($user)
            ->post(route('digital-detox.progress', $participation))
            ->assertRedirect();

        $participation->refresh();
        $this->assertSame(1, $participation->progress_value);
        $this->assertSame('in_progress', $participation->status);

        $this->actingAs($user)
            ->post(route('digital-detox.progress', $participation))
            ->assertRedirect();

        $participation->refresh();
        $this->assertSame(2, $participation->progress_value);
        $this->assertSame('completed', $participation->status);
        $this->assertNotNull($participation->completed_at);
        $this->assertSame(60, app(PointsService::class)->balanceFor($user));
    }

    public function test_a_challenge_rewards_points_only_once(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'target_value' => 1,
            'points_reward' => 40,
        ]);

        $this->actingAs($user)->post(route('digital-detox.start', $challenge));
        $participation = $user->userChallenges()->firstOrFail();

        $this->actingAs($user)->post(route('digital-detox.progress', $participation));
        $this->actingAs($user)->post(route('digital-detox.progress', $participation));
        $this->actingAs($user)->post(route('digital-detox.complete', $participation));

        $this->assertSame(40, app(PointsService::class)->balanceFor($user));
        $this->assertSame(
            1,
            PointsTransaction::query()
                ->where('source_type', 'challenge')
                ->where('source_id', $participation->id)
                ->count(),
        );
    }

    public function test_a_challenge_cannot_be_completed_before_the_target_is_reached(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'target_value' => 2,
            'points_reward' => 40,
        ]);

        $this->actingAs($user)->post(route('digital-detox.start', $challenge));
        $participation = $user->userChallenges()->firstOrFail();

        $this->actingAs($user)
            ->post(route('digital-detox.complete', $participation))
            ->assertSessionHasErrors('progress');

        $this->assertSame('in_progress', $participation->refresh()->status);
        $this->assertSame(0, app(PointsService::class)->balanceFor($user));
    }

    public function test_user_cannot_change_another_users_challenge(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $challenge = Challenge::factory()->create(['target_value' => 3]);

        $this->actingAs($owner)->post(route('digital-detox.start', $challenge));
        $participation = $owner->userChallenges()->firstOrFail();

        $this->actingAs($other)
            ->patch(route('digital-detox.update', $participation), [
                'target_sessions' => 1,
            ])
            ->assertForbidden();

        $this->actingAs($other)
            ->post(route('digital-detox.progress', $participation))
            ->assertForbidden();

        $this->actingAs($other)
            ->post(route('digital-detox.complete', $participation))
            ->assertForbidden();

        $participation->refresh();
        $this->assertSame(0, $participation->progress_value);
        $this->assertSame('in_progress', $participation->status);
    }

    public function test_challenge_history_and_progress_are_isolated_between_users(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'title' => 'Read for 15 Minutes',
            'target_value' => 1,
            'points_reward' => 30,
        ]);

        $this->actingAs($owner)->post(route('digital-detox.start', $challenge));
        $participation = $owner->userChallenges()->firstOrFail();
        $this->actingAs($owner)->post(route('digital-detox.progress', $participation));

        $this->actingAs($other)
            ->get(route('digital-detox'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('digital-detox')
                ->has('challenges', 1)
                ->where('challenges.0.userChallengeId', null)
                ->where('challenges.0.completedSessions', 0)
                ->has('history', 0));

        $this->actingAs($owner)
            ->get(route('digital-detox'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('digital-detox')
                ->has('history', 1)
                ->where('history.0.challengeTitle', 'Read for 15 Minutes')
                ->where('history.0.points', 30));
    }

    public function test_overdue_challenges_are_marked_as_failed_and_cannot_be_progressed(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'is_active' => true,
            'ends_at' => now()->subDay(),
            'target_value' => 2,
        ]);

        $participation = UserChallenge::factory()
            ->for($user)
            ->for($challenge)
            ->create([
                'status' => 'in_progress',
                'progress_value' => 1,
                'target_sessions' => 2,
            ]);

        $this->actingAs($user)
            ->get(route('digital-detox'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('digital-detox')
                ->where('challenges.0.status', 'failed'));

        $this->assertSame('failed', $participation->refresh()->status);

        $this->actingAs($user)
            ->post(route('digital-detox.progress', $participation))
            ->assertSessionHasErrors('progress');
    }

    public function test_dashboard_reflects_completed_challenges_and_points(): void
    {
        $user = User::factory()->create();
        $challenge = Challenge::factory()->create([
            'target_value' => 1,
            'points_reward' => 45,
        ]);

        $this->actingAs($user)->post(route('digital-detox.start', $challenge));
        $participation = $user->userChallenges()->firstOrFail();
        $this->actingAs($user)->post(route('digital-detox.progress', $participation));

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('garden.points', 45)
                ->has('challenges', 1)
                ->where('challenges.0.status', 'completed')
                ->where('challenges.0.completedSessions', 1)
                ->where('challenges.0.targetSessions', 1));
    }
}
