<?php

namespace Tests\Feature;

use App\Enums\MoodType;
use App\Enums\RecommendationStatus;
use App\Enums\RecommendationType;
use App\Models\DailyCheckIn;
use App\Models\Recommendation;
use App\Models\RecommendationLog;
use App\Models\User;
use App\Services\RecommendationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecommendationTest extends TestCase
{
    use RefreshDatabase;

    public function test_engine_recommends_a_check_in_when_no_check_in_exists(): void
    {
        $user = User::factory()->create();

        $recommendations = app(RecommendationService::class)->generate($user, force: true);

        $this->assertTrue(
            $recommendations->contains(
                fn (Recommendation $recommendation): bool => $recommendation->recommendation_type === RecommendationType::CheckIn,
            ),
        );
    }

    public function test_engine_generates_a_rest_recommendation_for_low_energy_and_focus(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Lelah->value,
            'energy_level' => 2,
            'focus_level' => 2,
        ]);

        $recommendations = app(RecommendationService::class)->generate($user, force: true);

        $rest = $recommendations->first(
            fn (Recommendation $recommendation): bool => $recommendation->recommendation_type === RecommendationType::Rest,
        );

        $this->assertNotNull($rest);
        $this->assertNotEmpty($rest->rationale);
        $this->assertSame(RecommendationStatus::Active, $rest->status);
        $this->assertNotNull($rest->generated_at);
    }

    public function test_engine_stores_input_and_output_snapshots_in_logs(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Lelah->value,
            'energy_level' => 2,
            'focus_level' => 2,
        ]);

        app(RecommendationService::class)->generate($user, force: true);

        $log = RecommendationLog::query()->where('user_id', $user->id)->first();

        $this->assertNotNull($log);
        $this->assertSame(RecommendationService::ANALYSIS_TYPE, $log->analysis_type);
        $this->assertSame(RecommendationService::ENGINE_VERSION, $log->engine_version);
        $this->assertIsArray($log->input_snapshot);
        $this->assertIsArray($log->output_snapshot);
        $this->assertArrayHasKey('signals', $log->input_snapshot);
        $this->assertArrayHasKey('candidate', $log->output_snapshot);
    }

    public function test_generating_twice_does_not_create_duplicate_active_recommendations_of_the_same_type(): void
    {
        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Lelah->value,
            'energy_level' => 1,
            'focus_level' => 1,
        ]);

        $service = app(RecommendationService::class);

        $service->generate($user, force: true);
        $service->generate($user, force: true);

        $restCount = Recommendation::query()
            ->where('user_id', $user->id)
            ->where('recommendation_type', RecommendationType::Rest->value)
            ->where('status', RecommendationStatus::Active->value)
            ->count();

        $this->assertSame(1, $restCount);
    }
}
