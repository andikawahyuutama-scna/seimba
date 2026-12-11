<?php

namespace Tests\Feature;

use App\Enums\MoodType;
use App\Models\DailyCheckIn;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DailyCheckInTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_save_a_daily_check_in(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('mood-energy.store'), [
            'mood_label' => MoodType::Tenang->value,
            'energy_level' => 4,
            'focus_level' => 3,
            'notes' => 'Hari ini cukup tenang.',
        ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('daily_check_ins', [
            'user_id' => $user->id,
            'check_in_date' => today()->startOfDay()->toDateTimeString(),
            'mood_label' => MoodType::Tenang->value,
            'energy_level' => 4,
            'focus_level' => 3,
            'notes' => 'Hari ini cukup tenang.',
        ]);
    }

    public function test_saving_again_on_the_same_day_updates_the_existing_check_in(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('mood-energy.store'), [
            'mood_label' => MoodType::Tenang->value,
            'energy_level' => 2,
            'focus_level' => 2,
            'notes' => 'Pagi.',
        ]);

        $this->actingAs($user)->post(route('mood-energy.store'), [
            'mood_label' => MoodType::Bahagia->value,
            'energy_level' => 5,
            'focus_level' => 4,
            'notes' => 'Sore.',
        ]);

        $this->assertSame(1, DailyCheckIn::query()->count());

        $this->assertDatabaseHas('daily_check_ins', [
            'user_id' => $user->id,
            'check_in_date' => today()->startOfDay()->toDateTimeString(),
            'mood_label' => MoodType::Bahagia->value,
            'energy_level' => 5,
            'focus_level' => 4,
            'notes' => 'Sore.',
        ]);
    }

    public function test_user_cannot_read_another_users_check_in(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        DailyCheckIn::factory()->for($other)->create([
            'mood_label' => MoodType::Tegang->value,
            'notes' => 'Catatan orang lain.',
        ]);

        $this->actingAs($user)
            ->get(route('mood-energy.history'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('mood-energy-history')
                ->has('reflections', 0));
    }

    public function test_mood_energy_page_exposes_today_check_in_and_chart(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Fokus->value,
            'energy_level' => 5,
            'focus_level' => 4,
        ]);

        $this->actingAs($user)
            ->get(route('mood-energy'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('mood-energy')
                ->where('todayCheckIn.mood', MoodType::Fokus->value)
                ->where('todayCheckIn.energy', 5)
                ->where('chart.has_data', true)
                ->has('chart.labels', 7)
                ->has('chart.energy', 7)
                ->has('chart.focus', 7));
    }
}
