<?php

namespace Tests\Feature;

use App\Enums\ScreenTimeCategory;
use App\Models\ScreenTimeEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ScreenTimeTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('screen-time'))->assertRedirect(route('login'));
    }

    public function test_user_can_create_a_screen_time_entry_with_app_usages(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('screen-time.store'), [
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 180,
            'notes' => 'Hari ini lebih terkendali.',
            'app_usages' => [
                [
                    'app_name' => 'Instagram',
                    'category' => ScreenTimeCategory::SocialMedia->value,
                    'duration_minutes' => 60,
                ],
                [
                    'app_name' => 'Notion',
                    'category' => ScreenTimeCategory::Productivity->value,
                    'duration_minutes' => 45,
                ],
            ],
        ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('screen_time_entries', [
            'user_id' => $user->id,
            'recorded_date' => today()->startOfDay()->toDateTimeString(),
            'total_duration_minutes' => 180,
            'notes' => 'Hari ini lebih terkendali.',
            'source_type' => 'manual',
        ]);

        $this->assertDatabaseHas('screen_time_app_usages', [
            'app_name' => 'Instagram',
            'category' => ScreenTimeCategory::SocialMedia->value,
            'duration_minutes' => 60,
        ]);
        $this->assertDatabaseHas('screen_time_app_usages', [
            'app_name' => 'Notion',
            'category' => ScreenTimeCategory::Productivity->value,
            'duration_minutes' => 45,
        ]);
    }

    public function test_saving_again_on_the_same_day_replaces_the_existing_entry(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('screen-time.store'), [
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 120,
            'app_usages' => [
                [
                    'app_name' => 'TikTok',
                    'category' => ScreenTimeCategory::Entertainment->value,
                    'duration_minutes' => 60,
                ],
            ],
        ]);

        $this->actingAs($user)->post(route('screen-time.store'), [
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 90,
            'notes' => 'Data diperbarui.',
            'app_usages' => [
                [
                    'app_name' => 'Notion',
                    'category' => ScreenTimeCategory::Productivity->value,
                    'duration_minutes' => 30,
                ],
            ],
        ]);

        $this->assertSame(1, ScreenTimeEntry::query()->count());
        $this->assertDatabaseHas('screen_time_entries', [
            'user_id' => $user->id,
            'recorded_date' => today()->startOfDay()->toDateTimeString(),
            'total_duration_minutes' => 90,
            'notes' => 'Data diperbarui.',
        ]);
        $this->assertDatabaseMissing('screen_time_app_usages', [
            'app_name' => 'TikTok',
        ]);
        $this->assertDatabaseHas('screen_time_app_usages', [
            'app_name' => 'Notion',
            'duration_minutes' => 30,
        ]);
    }

    public function test_user_can_update_an_existing_entry(): void
    {
        $user = User::factory()->create();
        $entry = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDay()->toDateString(),
            'total_duration_minutes' => 100,
            'notes' => 'Catatan lama.',
        ]);
        $entry->appUsages()->create([
            'app_name' => 'YouTube',
            'category' => ScreenTimeCategory::Entertainment->value,
            'duration_minutes' => 100,
        ]);

        $response = $this->actingAs($user)->patch(route('screen-time.update', $entry), [
            'recorded_date' => today()->subDay()->toDateString(),
            'total_duration_minutes' => 240,
            'notes' => 'Catatan baru.',
            'app_usages' => [
                [
                    'app_name' => 'Coursera',
                    'category' => ScreenTimeCategory::Education->value,
                    'duration_minutes' => 120,
                ],
            ],
        ]);

        $response->assertRedirect();

        $entry->refresh();
        $this->assertSame(240, $entry->total_duration_minutes);
        $this->assertSame('Catatan baru.', $entry->notes);
        $this->assertSame(1, $entry->appUsages()->count());
        $this->assertDatabaseMissing('screen_time_app_usages', [
            'app_name' => 'YouTube',
        ]);
        $this->assertDatabaseHas('screen_time_app_usages', [
            'app_name' => 'Coursera',
            'category' => ScreenTimeCategory::Education->value,
            'duration_minutes' => 120,
        ]);
    }

    public function test_user_can_delete_an_entry_and_its_app_usages(): void
    {
        $user = User::factory()->create();
        $entry = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
        ]);
        $entry->appUsages()->create([
            'app_name' => 'WhatsApp',
            'category' => ScreenTimeCategory::Communication->value,
            'duration_minutes' => 30,
        ]);

        $this->actingAs($user)
            ->delete(route('screen-time.destroy', $entry))
            ->assertRedirect();

        $this->assertDatabaseMissing('screen_time_entries', ['id' => $entry->id]);
        $this->assertDatabaseMissing('screen_time_app_usages', [
            'screen_time_entry_id' => $entry->id,
        ]);
    }

    public function test_durations_cannot_be_negative(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('screen-time.store'), [
                'recorded_date' => today()->toDateString(),
                'total_duration_minutes' => -1,
            ])
            ->assertSessionHasErrors('total_duration_minutes');

        $this->actingAs($user)
            ->post(route('screen-time.store'), [
                'recorded_date' => today()->toDateString(),
                'total_duration_minutes' => 60,
                'app_usages' => [
                    [
                        'app_name' => 'Instagram',
                        'category' => ScreenTimeCategory::SocialMedia->value,
                        'duration_minutes' => -5,
                    ],
                ],
            ])
            ->assertSessionHasErrors('app_usages.0.duration_minutes');

        $this->assertSame(0, ScreenTimeEntry::query()->count());
    }

    public function test_app_usage_total_cannot_exceed_the_entry_total(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('screen-time.store'), [
                'recorded_date' => today()->toDateString(),
                'total_duration_minutes' => 60,
                'app_usages' => [
                    [
                        'app_name' => 'YouTube',
                        'category' => ScreenTimeCategory::Entertainment->value,
                        'duration_minutes' => 90,
                    ],
                ],
            ])
            ->assertSessionHasErrors('app_usages');

        $this->assertSame(0, ScreenTimeEntry::query()->count());
    }

    public function test_updating_to_a_date_that_already_has_an_entry_is_rejected(): void
    {
        $user = User::factory()->create();
        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 120,
        ]);
        $yesterday = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDay()->toDateString(),
            'total_duration_minutes' => 60,
        ]);

        $this->actingAs($user)
            ->patch(route('screen-time.update', $yesterday), [
                'recorded_date' => today()->toDateString(),
            ])
            ->assertSessionHasErrors('recorded_date');
    }

    public function test_screen_time_entries_are_isolated_between_users(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $entry = ScreenTimeEntry::factory()->for($owner)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 150,
        ]);

        $this->actingAs($other)
            ->get(route('screen-time'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('screen-time')
                ->where('todayEntry', null)
                ->has('history', 0));

        $this->actingAs($other)
            ->patch(route('screen-time.update', $entry), [
                'total_duration_minutes' => 10,
            ])
            ->assertForbidden();

        $this->actingAs($other)
            ->delete(route('screen-time.destroy', $entry))
            ->assertForbidden();

        $this->actingAs($owner)
            ->get(route('screen-time'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('screen-time')
                ->where('todayEntry.id', $entry->id)
                ->where('todayEntry.totalDurationMinutes', 150)
                ->has('history', 1));

        $this->assertDatabaseHas('screen_time_entries', [
            'id' => $entry->id,
            'user_id' => $owner->id,
            'total_duration_minutes' => 150,
        ]);
    }

    public function test_daily_and_weekly_analytics_are_accurate(): void
    {
        $user = User::factory()->create();

        $todayEntry = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 120,
        ]);
        $todayEntry->appUsages()->createMany([
            [
                'app_name' => 'Instagram',
                'category' => ScreenTimeCategory::SocialMedia->value,
                'duration_minutes' => 60,
            ],
            [
                'app_name' => 'Notion',
                'category' => ScreenTimeCategory::Productivity->value,
                'duration_minutes' => 60,
            ],
        ]);

        $yesterday = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDay()->toDateString(),
            'total_duration_minutes' => 240,
        ]);
        $yesterday->appUsages()->create([
            'app_name' => 'Netflix',
            'category' => ScreenTimeCategory::Entertainment->value,
            'duration_minutes' => 240,
        ]);

        $sixDaysAgo = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDays(6)->toDateString(),
            'total_duration_minutes' => 60,
        ]);
        $sixDaysAgo->appUsages()->create([
            'app_name' => 'Podcast',
            'category' => ScreenTimeCategory::Other->value,
            'duration_minutes' => 60,
        ]);

        $sevenDaysAgo = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDays(7)->toDateString(),
            'total_duration_minutes' => 180,
        ]);
        $sevenDaysAgo->appUsages()->create([
            'app_name' => 'Instagram',
            'category' => ScreenTimeCategory::SocialMedia->value,
            'duration_minutes' => 180,
        ]);

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDays(8)->toDateString(),
            'total_duration_minutes' => 120,
        ]);

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->subDays(29)->toDateString(),
            'total_duration_minutes' => 300,
        ]);

        $this->actingAs($user)
            ->get(route('screen-time'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('screen-time')
                ->where('summary.todayMinutes', 120)
                ->where('summary.yesterdayMinutes', 240)
                ->where('summary.todayChangePercent', -50)
                ->where('summary.average7', 60)
                ->where('summary.average30', 34)
                ->where('summary.weekChangePercent', 40)
                ->where('summary.trackedDays7', 3)
                ->where('summary.trackedDays30', 6)
                ->has('chart.sevenDays.labels', 7)
                ->has('chart.sevenDays.dates', 7)
                ->has('chart.sevenDays.values', 7)
                ->where('chart.sevenDays.values.0', 60)
                ->where('chart.sevenDays.values.5', 240)
                ->where('chart.sevenDays.values.6', 120)
                ->where('chart.sevenDays.total', 420)
                ->has('chart.thirtyDays.values', 30)
                ->where('chart.thirtyDays.values.0', 300)
                ->where('chart.thirtyDays.values.29', 120)
                ->has('categories.today', 2)
                ->where('categories.sevenDays.0.key', ScreenTimeCategory::Entertainment->value)
                ->where('categories.sevenDays.0.minutes', 240)
                ->has('categories.sevenDays', 4)
                ->has('categories.thirtyDays', 4));
    }

    public function test_dashboard_reads_screen_time_from_the_database(): void
    {
        $user = User::factory()->create();
        $entry = ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 300,
        ]);
        $entry->appUsages()->createMany([
            [
                'app_name' => 'Instagram',
                'category' => ScreenTimeCategory::SocialMedia->value,
                'duration_minutes' => 120,
            ],
            [
                'app_name' => 'Notion',
                'category' => ScreenTimeCategory::Productivity->value,
                'duration_minutes' => 60,
            ],
        ]);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('screenTime.totalMinutes', 300)
                ->where('screenTime.hasData', true)
                ->has('screenTime.byCategory', 3)
                ->where('screenTime.byCategory.0.minutes', 120));
    }
}
