<?php

namespace Tests\Feature;

use App\Enums\TaskStatus;
use App\Models\Activity;
use App\Models\DailyCheckIn;
use App\Models\ScreenTimeEntry;
use App\Models\Task;
use App\Models\User;
use App\Models\UserPreference;
use App\Services\PreferenceService;
use App\Services\ReminderService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SmartReminderTest extends TestCase
{
    use RefreshDatabase;

    private function reminders(): ReminderService
    {
        return app(ReminderService::class);
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function userWithPreferences(array $overrides = []): User
    {
        $user = User::factory()->create();

        $defaults = [
            'timezone' => 'Asia/Jakarta',
            'notifications' => true,
            'reminder_enabled' => true,
            'daily_check_in_time' => '08:00',
            'preferred_break_duration' => 5,
        ];

        UserPreference::factory()->for($user)->create([
            'preferences' => array_merge($defaults, $overrides),
        ]);

        return $user;
    }

    /**
     * @return list<string>
     */
    private function runAt(User $user, string $moment): array
    {
        return $this->reminders()->sendDueFor(
            $user,
            CarbonImmutable::parse($moment, 'Asia/Jakarta'),
        );
    }

    public function test_no_reminders_are_sent_when_notifications_are_disabled(): void
    {
        $user = $this->userWithPreferences(['notifications' => false]);

        Task::factory()->for($user)->create([
            'due_at' => CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
            'scheduled_start_at' => CarbonImmutable::parse('2026-12-14 08:00:00', 'Asia/Jakarta'),
        ]);

        $sent = $this->runAt($user, '2026-12-14 09:05:00');

        $this->assertSame([], $sent);
        $this->assertSame(0, $user->notifications()->count());
    }

    public function test_no_reminders_are_sent_when_reminders_are_disabled(): void
    {
        $user = $this->userWithPreferences(['reminder_enabled' => false]);

        $sent = $this->runAt($user, '2026-12-14 12:00:00');

        $this->assertSame([], $sent);
        $this->assertSame(0, $user->notifications()->count());
    }

    public function test_upcoming_task_reminder_is_sent_and_not_duplicated(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => true, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        $task = Task::factory()->for($user)->create([
            'title' => 'Presentasi besok',
            'due_at' => CarbonImmutable::parse('2026-12-14 09:30:00', 'Asia/Jakarta'),
            'scheduled_start_at' => CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        ]);

        $first = $this->runAt($user, '2026-12-14 09:00:00');
        $second = $this->runAt($user, '2026-12-14 09:15:00');

        $this->assertSame(['task-upcoming:'.$task->id.':2026-12-14'], $first);
        $this->assertSame([], $second);
        $this->assertSame(1, $user->notifications()->count());
    }

    public function test_overdue_task_reminder_is_sent(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => true, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        $task = Task::factory()->for($user)->create([
            'title' => 'Tugas terlambat',
            'due_at' => CarbonImmutable::parse('2026-12-13 09:00:00', 'Asia/Jakarta'),
            'scheduled_start_at' => CarbonImmutable::parse('2026-12-13 08:00:00', 'Asia/Jakarta'),
        ]);

        $sent = $this->runAt($user, '2026-12-14 09:00:00');

        $this->assertSame(['task-overdue:'.$task->id.':2026-12-14'], $sent);
    }

    public function test_completed_tasks_do_not_generate_reminders(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => true, 'overdue_tasks' => true, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        Task::factory()->for($user)->completed()->create([
            'due_at' => CarbonImmutable::parse('2026-12-13 09:00:00', 'Asia/Jakarta'),
            'status' => TaskStatus::Completed->value,
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
    }

    public function test_check_in_reminder_respects_time_and_existing_check_in(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => true, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 07:30:00'));
        $this->assertSame(0, $user->notifications()->count());

        $sent = $this->runAt($user, '2026-12-14 08:05:00');

        $this->assertSame(['daily-check-in:2026-12-14'], $sent);
        $this->assertSame(1, $user->notifications()->count());

        // Running again on the same day must not create a duplicate.
        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
        $this->assertSame(1, $user->notifications()->count());
    }

    public function test_existing_check_in_suppresses_the_reminder(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => true, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => '2026-12-14',
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
    }

    public function test_work_break_reminder_fires_after_a_focus_block(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => true, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        $activity = Activity::factory()->for($user)->create([
            'activity_type' => 'focus',
            'started_at' => CarbonImmutable::parse('2026-12-14 08:30:00', 'Asia/Jakarta'),
            'ended_at' => CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
            'duration_minutes' => 30,
            'is_offline' => false,
        ]);

        $sent = $this->runAt($user, '2026-12-14 09:10:00');

        $this->assertSame(['work-break:'.$activity->id], $sent);
        $this->assertSame([], $this->runAt($user, '2026-12-14 09:20:00'));
    }

    public function test_work_break_reminder_is_skipped_when_a_break_follows(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => true, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        Activity::factory()->for($user)->create([
            'activity_type' => 'focus',
            'started_at' => CarbonImmutable::parse('2026-12-14 08:00:00', 'Asia/Jakarta'),
            'ended_at' => CarbonImmutable::parse('2026-12-14 08:30:00', 'Asia/Jakarta'),
            'duration_minutes' => 30,
        ]);

        Activity::factory()->for($user)->create([
            'activity_type' => 'break',
            'started_at' => CarbonImmutable::parse('2026-12-14 08:35:00', 'Asia/Jakarta'),
            'ended_at' => CarbonImmutable::parse('2026-12-14 08:45:00', 'Asia/Jakarta'),
            'duration_minutes' => 10,
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
    }

    public function test_screen_time_reminder_fires_when_over_the_limit(): void
    {
        $user = $this->userWithPreferences([
            'daily_screen_time_limit_minutes' => 60,
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => true, 'weekly_insight' => false],
        ]);

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => '2026-12-14',
            'total_duration_minutes' => 120,
        ]);

        $sent = $this->runAt($user, '2026-12-14 12:00:00');

        $this->assertSame(['screen-time-over-limit:2026-12-14'], $sent);
    }

    public function test_screen_time_reminder_is_skipped_when_under_the_limit(): void
    {
        $user = $this->userWithPreferences([
            'daily_screen_time_limit_minutes' => 60,
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => true, 'weekly_insight' => false],
        ]);

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => '2026-12-14',
            'total_duration_minutes' => 30,
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 12:00:00'));
    }

    public function test_digital_habit_reminder_fires_in_the_evening_without_offline_activity(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => true, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        Activity::factory()->for($user)->create([
            'activity_type' => 'focus',
            'started_at' => CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
            'ended_at' => CarbonImmutable::parse('2026-12-14 10:00:00', 'Asia/Jakarta'),
            'is_offline' => false,
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 16:00:00'));
        $this->assertSame(
            ['digital-habit:2026-12-14'],
            $this->runAt($user, '2026-12-14 17:30:00'),
        );
    }

    public function test_digital_habit_reminder_is_skipped_after_offline_activity(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => true, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        Activity::factory()->for($user)->create([
            'activity_type' => 'exercise',
            'started_at' => CarbonImmutable::parse('2026-12-14 17:00:00', 'Asia/Jakarta'),
            'ended_at' => CarbonImmutable::parse('2026-12-14 17:20:00', 'Asia/Jakarta'),
            'is_offline' => true,
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 18:00:00'));
    }

    public function test_weekly_insight_reminder_only_fires_on_sunday_evening(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => true],
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-13 18:00:00'));

        $sent = $this->runAt($user, '2026-12-13 19:05:00');

        $this->assertCount(1, $sent);
        $this->assertStringStartsWith('weekly-insight:', $sent[0]);
    }

    public function test_scheduler_command_sends_reminders_for_users(): void
    {
        $user = $this->userWithPreferences([
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => true, 'daily_check_in' => false, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        Task::factory()->for($user)->create([
            'due_at' => now()->subHour(),
            'scheduled_start_at' => now()->subHours(2),
        ]);

        $this->artisan('seimba:send-reminders', ['--user' => $user->id])
            ->expectsOutputToContain('Sent 1 reminder(s).')
            ->assertSuccessful();

        $this->assertSame(1, $user->notifications()->count());
    }

    public function test_corrupt_stored_timezone_falls_back_without_aborting(): void
    {
        $user = $this->userWithPreferences([
            'timezone' => 'Not/A-Real-Zone',
            'reminder_categories' => ['upcoming_tasks' => false, 'overdue_tasks' => false, 'daily_check_in' => true, 'work_break' => false, 'digital_habits' => false, 'screen_time' => false, 'weekly_insight' => false],
        ]);

        $sent = $this->reminders()->sendDueFor(
            $user,
            CarbonImmutable::parse('2026-12-14 08:05:00', 'Asia/Jakarta'),
        );

        $this->assertSame(['daily-check-in:2026-12-14'], $sent);
    }

    public function test_command_continues_after_one_user_fails(): void
    {
        $failing = User::factory()->create();
        $healthy = User::factory()->create();

        $reminders = \Mockery::mock(ReminderService::class);
        $reminders->shouldReceive('sendDueFor')->andReturnUsing(
            function (User $user) use ($failing): array {
                if ($user->id === $failing->id) {
                    throw new \RuntimeException('Corrupt preference row.');
                }

                return ['delivered'];
            },
        );

        $this->app->instance(ReminderService::class, $reminders);

        $this->artisan('seimba:send-reminders')
            ->expectsOutputToContain('Sent 1 reminder(s).')
            ->assertSuccessful();
    }

    public function test_preference_service_reports_reminder_gating(): void
    {
        $user = $this->userWithPreferences(['notifications' => false]);
        $preferences = app(PreferenceService::class);

        $this->assertFalse($preferences->remindersEnabled($user));

        UserPreference::query()->where('user_id', $user->id)->update([
            'preferences' => json_encode(['notifications' => true, 'reminder_enabled' => false]),
        ]);

        $this->assertFalse($preferences->remindersEnabled($user->fresh()));
    }
}
