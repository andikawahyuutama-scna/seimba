<?php

namespace Tests\Feature;

use App\Enums\MoodType;
use App\Enums\TaskStatus;
use App\Models\DailyCheckIn;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));

        $response->assertRedirect(route('login'));
    }

    public function test_unverified_users_are_redirected_to_email_verification()
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertRedirect(route('verification.notice'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    public function test_dashboard_props_come_from_the_database(): void
    {
        $user = User::factory()->create();

        Task::factory()->for($user)->create([
            'title' => 'Tugas selesai',
            'status' => TaskStatus::Completed,
            'completed_at' => now(),
        ]);
        Task::factory()->for($user)->create([
            'title' => 'Tugas tertunda',
            'status' => TaskStatus::Pending,
            'completed_at' => null,
        ]);

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Tenang->value,
            'energy_level' => 4,
            'focus_level' => 3,
        ]);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('userName', $user->name)
                ->where('totalTasks', 2)
                ->where('completedTasks', 1)
                ->where('todayCheckIn.mood', MoodType::Tenang->value)
                ->where('todayCheckIn.energy', 4)
                ->where('todayCheckIn.focus', 3)
                ->has('latestTasks', 2)
                ->has('pendingTasks', 1)
                ->where('pendingTasks.0.title', 'Tugas tertunda')
                ->has('recommendations')
                ->has('activitySummary', 4));
    }

    public function test_dashboard_uses_safe_defaults_when_the_user_has_no_activity(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('dashboard')
                ->where('totalTasks', 0)
                ->where('completedTasks', 0)
                ->where('todayCheckIn', null)
                ->where('screenTime.totalMinutes', 0)
                ->where('challenges', [])
                ->where('garden.points', 0)
                ->where('garden.growthPoints', 0)
                ->has('habits', 3));
    }
}
