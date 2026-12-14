<?php

namespace Tests\Feature;

use App\Models\PointsTransaction;
use App\Models\Task;
use App\Models\User;
use App\Services\GardenService;
use App\Services\PointsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class PointsTest extends TestCase
{
    use RefreshDatabase;

    private function service(): PointsService
    {
        return app(PointsService::class);
    }

    public function test_balance_is_derived_from_the_ledger(): void
    {
        $user = User::factory()->create();

        PointsTransaction::factory()->for($user)->create([
            'transaction_type' => 'earn',
            'amount' => 120,
            'source_type' => 'challenge',
            'source_id' => 1,
        ]);
        PointsTransaction::factory()->for($user)->create([
            'transaction_type' => 'spend',
            'amount' => 45,
            'source_type' => 'garden_item',
            'source_id' => 1,
        ]);

        $this->assertSame(75, $this->service()->balanceFor($user));
        $this->assertSame(
            ['balance' => 75, 'earned' => 120, 'spent' => 45],
            $this->service()->summaryFor($user),
        );
    }

    public function test_award_is_idempotent_for_the_same_source(): void
    {
        $user = User::factory()->create();

        $first = $this->service()->award($user, 40, 'challenge', 10, 'Reward');
        $second = $this->service()->award($user, 40, 'challenge', 10, 'Reward');

        $this->assertSame($first->id, $second->id);
        $this->assertSame(40, $this->service()->balanceFor($user));
        $this->assertSame(1, PointsTransaction::query()->count());
    }

    public function test_new_point_awards_grow_the_garden_and_restore_wilted_plants(): void
    {
        $user = User::factory()->create();
        $first = $this->service()->award($user, 40, 'challenge', 10, 'Reward');

        $garden = $user->userGarden()->firstOrFail();
        $garden->update([
            'garden_state' => [
                'planted_items' => ['sage'],
                'last_activity_at' => now()->toIso8601String(),
            ],
        ]);

        $this->travel(11)->hours();
        $this->assertFalse(app(GardenService::class)->isWilted($garden->refresh()));

        $this->travel(1)->hours();
        $this->assertTrue(app(GardenService::class)->isWilted($garden->refresh()));
        $lastActivityAt = $garden->garden_state['last_activity_at'];

        $duplicate = $this->service()->award($user, 40, 'challenge', 10, 'Reward');
        $garden->refresh();

        $this->assertSame(40, $garden->experience);
        $this->assertSame($lastActivityAt, $garden->garden_state['last_activity_at']);
        $this->assertTrue(app(GardenService::class)->isWilted($garden));
        $this->assertSame(1, PointsTransaction::query()->count());
        $this->assertSame($first->id, $duplicate->id);

        $this->service()->award($user, 15, 'task', 22, 'Task reward');
        $garden->refresh();

        $this->assertSame(55, $garden->experience);
        $this->assertFalse(app(GardenService::class)->isWilted($garden));
        $this->assertNotSame($lastActivityAt, $garden->garden_state['last_activity_at']);
    }

    public function test_point_awards_advance_the_garden_level_with_its_experience(): void
    {
        $user = User::factory()->create();
        $this->service()->award($user, 149, 'challenge', 10, 'Reward');

        $garden = $user->userGarden()->firstOrFail();
        $this->assertSame(149, $garden->experience);
        $this->assertSame(1, $garden->level);

        $this->service()->award($user, 1, 'task', 22, 'Task reward');
        $garden->refresh();

        $this->assertSame(150, $garden->experience);
        $this->assertSame(2, $garden->level);
    }

    public function test_garden_care_does_not_refresh_the_point_award_timer(): void
    {
        $user = User::factory()->create();
        $this->service()->award($user, 50, 'challenge', 10, 'Reward');

        $garden = $user->userGarden()->firstOrFail();
        $garden->update([
            'garden_state' => [
                'planted_items' => ['sage'],
                'last_activity_at' => now()->toIso8601String(),
            ],
        ]);
        $lastActivityAt = $garden->garden_state['last_activity_at'];

        $this->travel(13)->hours();
        app(GardenService::class)->care($user);
        $garden->refresh();

        $this->assertSame(80, $garden->experience);
        $this->assertSame($lastActivityAt, $garden->garden_state['last_activity_at']);
        $this->assertTrue(app(GardenService::class)->isWilted($garden));
    }

    public function test_spend_reduces_the_balance(): void
    {
        $user = User::factory()->create();
        $this->service()->award($user, 100, 'challenge', 1, 'Reward');

        $this->service()->spend($user, 30, 'garden_item', 1, 'Membeli item');

        $this->assertSame(70, $this->service()->balanceFor($user));
        $this->assertDatabaseHas('points_transactions', [
            'user_id' => $user->id,
            'transaction_type' => 'spend',
            'amount' => 30,
            'source_type' => 'garden_item',
            'source_id' => 1,
        ]);
    }

    public function test_spend_cannot_take_the_balance_below_zero(): void
    {
        $user = User::factory()->create();
        $this->service()->award($user, 20, 'challenge', 1, 'Reward');

        try {
            $this->service()->spend($user, 50, 'garden_item', 1, 'Membeli item');
            $this->fail('Spending more than the balance should fail.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('points', $exception->errors());
        }

        $this->assertSame(20, $this->service()->balanceFor($user));
        $this->assertDatabaseMissing('points_transactions', [
            'user_id' => $user->id,
            'transaction_type' => 'spend',
        ]);
    }

    public function test_a_failed_spend_does_not_change_the_balance(): void
    {
        $user = User::factory()->create();
        $this->service()->award($user, 100, 'challenge', 1, 'Reward');
        $this->service()->spend($user, 30, 'garden_item', 5, 'Membeli item');

        try {
            $this->service()->spend($user, 30, 'garden_item', 5, 'Membeli item');
            $this->fail('A duplicate source should not be charged twice.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('points', $exception->errors());
        }

        $this->assertSame(70, $this->service()->balanceFor($user));
        $this->assertSame(
            1,
            PointsTransaction::query()
                ->where('transaction_type', 'spend')
                ->where('source_type', 'garden_item')
                ->where('source_id', 5)
                ->count(),
        );
    }

    public function test_history_returns_the_latest_transactions_newest_first(): void
    {
        $user = User::factory()->create();

        $first = $this->service()->award($user, 50, 'challenge', 1, 'Reward pertama');
        $second = $this->service()->spend($user, 20, 'garden_care', null, 'Rawat taman');
        $third = $this->service()->award($user, 10, 'check_in', 1, 'Check-in');

        $history = $this->service()->transactionsFor($user, 2);

        $this->assertCount(2, $history);
        $this->assertSame($third->id, $history[0]->id);
        $this->assertSame($second->id, $history[1]->id);
        $this->assertNotContains($first->id, $history->pluck('id')->all());
    }

    public function test_mood_check_in_awards_points_only_once_per_day(): void
    {
        $user = User::factory()->create();

        $payload = [
            'mood_label' => 'Tenang',
            'energy_level' => 4,
            'focus_level' => 4,
            'notes' => 'Pagi.',
        ];

        $this->actingAs($user)->post(route('mood-energy.store'), $payload);
        $this->actingAs($user)->post(route('mood-energy.store'), $payload);

        $this->assertSame(10, $this->service()->balanceFor($user));
        $this->assertSame(1, PointsTransaction::query()->count());
    }

    public function test_completing_a_task_awards_points_only_once(): void
    {
        $user = User::factory()->create();
        $task = Task::factory()->for($user)->create();

        $this->actingAs($user)->patch(route('tasks.toggle', $task));
        $this->actingAs($user)->patch(route('tasks.toggle', $task));
        $this->actingAs($user)->patch(route('tasks.toggle', $task));

        $this->assertSame(25, $this->service()->balanceFor($user));
        $this->assertSame(
            1,
            PointsTransaction::query()
                ->where('source_type', 'task')
                ->where('source_id', $task->id)
                ->count(),
        );
    }
}
