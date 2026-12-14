<?php

namespace Tests\Feature;

use App\Models\GardenItem;
use App\Models\PointsTransaction;
use App\Models\User;
use App\Models\UserGarden;
use App\Services\GardenService;
use App\Services\PointsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GardenTest extends TestCase
{
    use RefreshDatabase;

    private function givePoints(User $user, int $amount, int $sourceId = 1): void
    {
        PointsTransaction::factory()->for($user)->create([
            'transaction_type' => 'earn',
            'amount' => $amount,
            'source_type' => 'test_seed',
            'source_id' => $sourceId,
            'description' => 'Test points',
        ]);
    }

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('seimba-garden'))->assertRedirect(route('login'));
    }

    public function test_garden_page_only_exposes_the_authenticated_users_garden(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $this->givePoints($user, 100, 1);
        $this->givePoints($other, 50, 2);

        UserGarden::factory()->for($other)->create([
            'experience' => 200,
            'garden_state' => ['planted_items' => ['olive']],
        ]);

        GardenItem::factory()->create([
            'name' => 'Pakis Sage',
            'asset_key' => 'sage',
            'cost_points' => 60,
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->get(route('seimba-garden'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('seimba-garden')
                ->where('points', 100)
                ->where('garden.experience', 0)
                ->where('garden.plantedItems', [])
                ->has('catalog', 1)
                ->where('catalog.0.assetKey', 'sage')
                ->where('catalog.0.owned', false)
                ->where('careCost', 30)
                ->where('garden.isWilted', false));

        $this->assertDatabaseHas('user_gardens', [
            'user_id' => $user->id,
            'experience' => 0,
        ]);

        $otherGarden = $other->userGarden()->firstOrFail();
        $this->assertSame(['olive'], $otherGarden->garden_state['planted_items']);
    }

    public function test_garden_page_shows_wilted_plants_until_points_are_awarded(): void
    {
        $user = User::factory()->create();
        $item = GardenItem::factory()->create([
            'asset_key' => 'sage',
            'cost_points' => 0,
            'is_active' => true,
        ]);

        app(GardenService::class)->purchase($user, $item);
        $this->travel(12)->hours();

        $this->actingAs($user)
            ->get(route('seimba-garden'))
            ->assertInertia(fn ($page) => $page
                ->component('seimba-garden')
                ->where('garden.isWilted', true));

        app(PointsService::class)->award($user, 5, 'task', 50, 'Task reward');

        $this->actingAs($user)
            ->get(route('seimba-garden'))
            ->assertInertia(fn ($page) => $page
                ->component('seimba-garden')
                ->where('garden.experience', 5)
                ->where('garden.isWilted', false));
    }

    public function test_buying_an_item_deducts_points_and_marks_it_owned(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 100);

        $item = GardenItem::factory()->create([
            'name' => 'Pakis Sage',
            'asset_key' => 'sage',
            'cost_points' => 60,
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->post(route('seimba-garden.purchase', $item))
            ->assertRedirect();

        $this->assertSame(40, app(PointsService::class)->balanceFor($user));

        $garden = $user->userGarden()->firstOrFail();
        $this->assertContains('sage', $garden->garden_state['planted_items']);

        $this->actingAs($user)
            ->get(route('seimba-garden'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('seimba-garden')
                ->where('garden.plantedItems', ['sage'])
                ->where('catalog.0.owned', true)
                ->where('points', 40));

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('garden.plantedItems', ['sage']));

        $this->assertDatabaseHas('points_transactions', [
            'user_id' => $user->id,
            'transaction_type' => 'spend',
            'amount' => 60,
            'source_type' => 'garden_item',
            'source_id' => $item->id,
        ]);
    }

    public function test_purchased_item_with_an_unmapped_asset_still_appears_in_both_gardens(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 50);

        $item = GardenItem::factory()->create([
            'asset_key' => 'custom-flower',
            'cost_points' => 20,
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->post(route('seimba-garden.purchase', $item))
            ->assertRedirect();

        $this->actingAs($user)
            ->get(route('seimba-garden'))
            ->assertInertia(fn ($page) => $page
                ->where('garden.plantedItems', ['custom-flower'])
                ->where('catalog.0.owned', true));

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertInertia(fn ($page) => $page
                ->where('garden.plantedItems', ['custom-flower']));
    }

    public function test_buying_without_enough_points_is_rejected_without_side_effects(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 10);

        $item = GardenItem::factory()->create([
            'asset_key' => 'olive',
            'cost_points' => 60,
            'is_active' => true,
        ]);

        $this->actingAs($user)
            ->post(route('seimba-garden.purchase', $item))
            ->assertSessionHasErrors('points');

        $this->assertSame(10, app(PointsService::class)->balanceFor($user));
        $this->assertDatabaseMissing('points_transactions', [
            'user_id' => $user->id,
            'transaction_type' => 'spend',
        ]);
        $this->assertNull($user->userGarden()->first());
    }

    public function test_the_same_item_cannot_be_bought_twice(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 200);

        $item = GardenItem::factory()->create([
            'asset_key' => 'stones',
            'cost_points' => 70,
            'is_active' => true,
        ]);

        $this->actingAs($user)->post(route('seimba-garden.purchase', $item));
        $this->actingAs($user)
            ->post(route('seimba-garden.purchase', $item))
            ->assertSessionHasErrors('item');

        $this->assertSame(130, app(PointsService::class)->balanceFor($user));
        $this->assertSame(
            1,
            PointsTransaction::query()
                ->where('transaction_type', 'spend')
                ->where('source_type', 'garden_item')
                ->where('source_id', $item->id)
                ->count(),
        );

        $garden = $user->userGarden()->firstOrFail();
        $this->assertSame(
            1,
            count(array_keys($garden->garden_state['planted_items'], 'stones', true)),
        );
    }

    public function test_caring_for_the_garden_spends_points_and_grows_experience(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 100);

        $this->actingAs($user)
            ->post(route('seimba-garden.care'))
            ->assertRedirect();

        $garden = $user->userGarden()->firstOrFail();
        $this->assertSame(30, $garden->experience);
        $this->assertSame(1, $garden->level);
        $this->assertSame(70, app(PointsService::class)->balanceFor($user));

        $this->actingAs($user)
            ->post(route('seimba-garden.care'))
            ->assertRedirect();

        $garden->refresh();
        $this->assertSame(60, $garden->experience);
        $this->assertSame(2, $garden->garden_state['care_count']);
        $this->assertSame(40, app(PointsService::class)->balanceFor($user));
    }

    public function test_caring_without_enough_points_does_not_grow_the_garden(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 10);

        $this->actingAs($user)
            ->post(route('seimba-garden.care'))
            ->assertSessionHasErrors('points');

        $this->assertSame(10, app(PointsService::class)->balanceFor($user));
        $this->assertNull($user->userGarden()->first());
    }

    public function test_garden_page_exposes_recent_points_history(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 100);

        $this->actingAs($user)->post(route('seimba-garden.care'));

        $this->actingAs($user)
            ->get(route('seimba-garden'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('seimba-garden')
                ->has('pointsHistory', 2)
                ->where('pointsHistory.0.type', 'spend')
                ->where('pointsHistory.0.amount', 30)
                ->where('pointsHistory.1.type', 'earn')
                ->where('pointsHistory.1.amount', 100));
    }

    public function test_dashboard_reflects_garden_points_and_growth(): void
    {
        $user = User::factory()->create();
        $this->givePoints($user, 80);

        UserGarden::factory()->for($user)->create([
            'experience' => 320,
            'garden_state' => [
                'planted_items' => ['sage', 'olive', 'custom-item-1'],
            ],
        ]);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('garden.points', 80)
                ->where('garden.growthPoints', 320)
                ->where('garden.stage', 3)
                ->where('garden.target', 600)
                ->where('garden.plantedItems', [
                    'sage',
                    'olive',
                    'custom-item-1',
                ]));
    }
}
