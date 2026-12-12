<?php

namespace Tests\Feature;

use App\Enums\MoodType;
use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\DailyCheckIn;
use App\Models\ScreenTimeEntry;
use App\Models\Task;
use App\Models\User;
use App\Models\UserDataConsent;
use App\Models\UserGarden;
use App\Models\UserPreference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PersonalInsightTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $this->get(route('personal-insight'))
            ->assertRedirect(route('login'));

        $this->getJson(route('personal-insight.weekly'))
            ->assertUnauthorized();
    }

    public function test_unverified_users_are_redirected_to_email_verification(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertRedirect(route('verification.notice'));
    }

    public function test_authenticated_users_can_visit_the_personal_insight_page(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('personal-insight')
                ->has('range')
                ->has('stats')
                ->has('mood.series')
                ->has('screenTime.series')
                ->has('productivity.series')
                ->has('habits')
                ->has('reflections')
                ->has('recommendations')
                ->has('consent')
                ->has('empty')
                ->has('meta'));
    }

    public function test_default_range_is_the_last_seven_days(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(fn ($page) => $page
                ->where('range.days', 7)
                ->where('range.endDate', today()->toDateString())
                ->where('range.startDate', today()->subDays(6)->toDateString()));
    }

    public function test_insight_statistics_are_calculated_from_the_authenticated_users_data(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Tenang->value,
            'energy_level' => 4,
            'focus_level' => 3,
        ]);

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 200,
        ]);

        Task::factory()->for($user)->create([
            'status' => TaskStatus::Completed,
            'completed_at' => now(),
        ]);
        Task::factory()->for($user)->create([
            'status' => TaskStatus::Pending,
            'completed_at' => null,
        ]);

        Activity::factory()->for($user)->create([
            'started_at' => now(),
            'duration_minutes' => 45,
            'is_offline' => true,
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('stats.checkIns.totalInRange', 1)
                ->where('stats.checkIns.averageEnergy', 4)
                ->where('stats.checkIns.averageFocus', 3)
                ->where('stats.screenTime.totalMinutes', 200)
                ->where('stats.screenTime.trackedDays', 1)
                ->where('stats.tasks.completed', 1)
                ->where('stats.tasks.pending', 1)
                ->where('productivity.summary.offlineMinutes', 45)
                ->where('empty.hasAnyData', true)
                ->where('empty.insufficientHistory', true));
    }

    public function test_insight_data_is_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        DailyCheckIn::factory()->for($other)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Tenang->value,
        ]);

        ScreenTimeEntry::factory()->for($other)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 300,
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(fn ($page) => $page
                ->where('stats.checkIns.totalInRange', 0)
                ->where('stats.screenTime.totalMinutes', 0)
                ->where('empty.hasAnyData', false));
    }

    public function test_insight_page_uses_safe_empty_defaults_when_no_data_exists(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(fn ($page) => $page
                ->where('stats.tasks.total', 0)
                ->where('stats.screenTime.totalMinutes', 0)
                ->where('stats.screenTime.averageMinutes', null)
                ->where('mood.summary.hasData', false)
                ->where('empty.hasAnyData', false)
                ->where('empty.message', fn (mixed $message): bool => is_string($message) && $message !== '')
                ->where('habits.0.progress', 0)
                ->where('reflections', []));
    }

    public function test_screen_time_series_uses_null_for_untracked_days(): void
    {
        $user = User::factory()->create();

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 120,
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(fn ($page) => $page
                ->has('screenTime.series', 7)
                ->where('screenTime.series.6.date', today()->toDateString())
                ->where('screenTime.series.6.minutes', 120)
                ->where('screenTime.series.6.hasData', true)
                ->where('screenTime.series.0.minutes', null)
                ->where('screenTime.series.0.hasData', false));
    }

    public function test_range_filter_excludes_data_outside_the_selected_dates(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->subDays(20)->toDateString(),
            'mood_label' => MoodType::Tenang->value,
        ]);

        $start = today()->subDays(3)->toDateString();
        $end = today()->toDateString();

        $this->actingAs($user)
            ->get(route('personal-insight', ['start_date' => $start, 'end_date' => $end]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('range.days', 4)
                ->where('range.startDate', $start)
                ->where('range.endDate', $end)
                ->where('stats.checkIns.totalInRange', 0));
    }

    public function test_range_without_data_reports_empty_even_when_older_data_exists(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->subDays(40)->toDateString(),
            'mood_label' => MoodType::Tenang->value,
        ]);
        Task::factory()->for($user)->create([
            'status' => TaskStatus::Completed,
            'completed_at' => now()->subDays(40),
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight', [
                'start_date' => today()->subDays(3)->toDateString(),
                'end_date' => today()->toDateString(),
            ]))
            ->assertInertia(fn ($page) => $page
                ->where('empty.hasAnyData', false)
                ->where('empty.message', fn (mixed $message): bool => is_string($message) && $message !== '')
                ->where('productivity.series.0.completedTasks', 0));
    }

    public function test_range_validation_rejects_invalid_dates(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('personal-insight', [
                'start_date' => today()->toDateString(),
                'end_date' => today()->subDays(2)->toDateString(),
            ]))
            ->assertSessionHasErrors('start_date');

        $this->actingAs($user)
            ->get(route('personal-insight', [
                'end_date' => today()->addDay()->toDateString(),
            ]))
            ->assertSessionHasErrors('end_date');

        $this->actingAs($user)
            ->get(route('personal-insight', [
                'start_date' => today()->subDays(400)->toDateString(),
                'end_date' => today()->toDateString(),
            ]))
            ->assertSessionHasErrors('start_date');

        $this->actingAs($user)
            ->get(route('personal-insight', [
                'start_date' => 'not-a-date',
            ]))
            ->assertSessionHasErrors('start_date');
    }

    public function test_weekly_report_returns_calculated_facts_without_ai_interpretation(): void
    {
        $user = User::factory()->create();

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 180,
        ]);

        $response = $this->actingAs($user)->getJson(route('personal-insight.weekly'));

        $response->assertOk()
            ->assertJsonPath('report', 'weekly')
            ->assertJsonPath('stats.screenTime.totalMinutes', 180)
            ->assertJsonPath('consent.0.allowed', false)
            ->assertJsonMissingPath('interpretation')
            ->assertJsonStructure([
                'report',
                'weekStart',
                'weekEnd',
                'range' => ['startDate', 'endDate', 'days'],
                'stats' => ['tasks', 'screenTime', 'checkIns', 'challenges', 'points', 'garden'],
                'consent' => [['category', 'label', 'allowed']],
            ]);
    }

    public function test_weekly_report_is_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        ScreenTimeEntry::factory()->for($other)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 500,
        ]);

        $this->actingAs($user)
            ->getJson(route('personal-insight.weekly'))
            ->assertOk()
            ->assertJsonPath('stats.screenTime.totalMinutes', 0);
    }

    public function test_consent_state_reflects_recorded_consents(): void
    {
        $user = User::factory()->create();

        UserDataConsent::query()->create([
            'user_id' => $user->id,
            'data_category' => 'mood',
            'is_allowed' => true,
            'consent_version' => '2026-12',
            'consented_at' => now(),
            'revoked_at' => null,
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(function ($page): void {
                $consent = collect($page->toArray()['props']['consent']);

                $this->assertTrue(
                    $consent->firstWhere('category', 'mood')['allowed'],
                );
                $this->assertFalse(
                    $consent->firstWhere('category', 'tasks')['allowed'],
                );
            });
    }

    public function test_screen_time_limit_comes_from_user_preferences(): void
    {
        $user = User::factory()->create();

        UserPreference::factory()->for($user)->create([
            'preferences' => [
                'timezone' => 'Asia/Jakarta',
                'daily_screen_time_limit_minutes' => 120,
            ],
        ]);

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 200,
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(fn ($page) => $page
                ->where('stats.screenTime.limitMinutes', 120)
                ->where('stats.screenTime.overLimitDays', 1));
    }

    public function test_garden_progress_is_included_when_a_garden_exists(): void
    {
        $user = User::factory()->create();

        UserGarden::factory()->for($user)->create([
            'level' => 2,
            'experience' => 150,
        ]);

        $this->actingAs($user)
            ->get(route('personal-insight'))
            ->assertInertia(fn ($page) => $page
                ->where('stats.garden.hasGarden', true)
                ->where('stats.garden.level', 2)
                ->where('stats.garden.experience', 150));
    }
}
