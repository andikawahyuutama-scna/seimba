<?php

namespace Tests\Feature;

use App\Enums\NotificationCategory;
use App\Models\User;
use App\Models\UserPreference;
use App\Services\NotificationService;
use App\Services\PreferenceService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuietHoursNotificationTest extends TestCase
{
    use RefreshDatabase;

    private function userWithQuietHours(): User
    {
        $user = User::factory()->create();

        UserPreference::factory()->for($user)->create([
            'preferences' => [
                'timezone' => 'Asia/Jakarta',
                'notifications' => true,
                'reminder_enabled' => true,
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '22:00',
                'quiet_hours_end' => '07:00',
            ],
        ]);

        return $user;
    }

    public function test_in_app_notifications_are_suppressed_during_quiet_hours(): void
    {
        $user = $this->userWithQuietHours();

        $this->travelTo(CarbonImmutable::parse('2026-12-14 23:30:00', 'Asia/Jakarta'));

        try {
            $sent = app(NotificationService::class)->sendOnce(
                $user,
                'quiet-hours-once',
                NotificationCategory::Tasks,
                'Jangan kirim',
                'Pesan ini harus ditahan.',
                '/task-planner',
            );

            $this->assertFalse($sent);
            $this->assertDatabaseCount('notifications', 0);
        } finally {
            $this->travelBack();
        }
    }

    public function test_in_app_notifications_resume_after_quiet_hours_end(): void
    {
        $user = $this->userWithQuietHours();

        $this->travelTo(CarbonImmutable::parse('2026-12-15 07:00:00', 'Asia/Jakarta'));

        try {
            $sent = app(NotificationService::class)->sendOnce(
                $user,
                'quiet-hours-resumed',
                NotificationCategory::Tasks,
                'Boleh kirim',
                'Pesan ini boleh dikirim setelah jam tenang.',
                '/task-planner',
            );

            $this->assertTrue($sent);
            $this->assertDatabaseCount('notifications', 1);
        } finally {
            $this->travelBack();
        }
    }

    public function test_preference_changes_take_effect_immediately_for_notifications(): void
    {
        $user = $this->userWithQuietHours();

        $this->travelTo(CarbonImmutable::parse('2026-12-14 23:30:00', 'Asia/Jakarta'));

        try {
            app(PreferenceService::class)->updateFor($user, [
                'quiet_hours_enabled' => false,
            ]);

            $sent = app(NotificationService::class)->sendOnce(
                $user->fresh(),
                'quiet-hours-disabled',
                NotificationCategory::Tasks,
                'Boleh kirim',
                'Jam tenang dimatikan.',
                '/task-planner',
            );

            $this->assertTrue($sent);
            $this->assertDatabaseCount('notifications', 1);
        } finally {
            $this->travelBack();
        }
    }
}
