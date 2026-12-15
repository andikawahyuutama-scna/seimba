<?php

namespace Tests\Feature;

use App\Enums\NotificationCategory;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\DailyCheckIn;
use App\Models\PushSubscription;
use App\Models\ReminderDelivery;
use App\Models\Task;
use App\Models\User;
use App\Models\UserPreference;
use App\Notifications\SeimbaNotification;
use App\Services\NotificationService;
use App\Services\PreferenceService;
use App\Services\ReminderService;
use App\Services\WebPushService;
use Carbon\CarbonImmutable;
use GuzzleHttp\Psr7\Response;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Psr\Http\Client\ClientInterface;
use Psr\Http\Message\RequestInterface;
use Psr\Http\Message\ResponseInterface;
use RuntimeException;
use Tests\TestCase;

class SmartReminderStage10Test extends TestCase
{
    use RefreshDatabase;

    private const ENDPOINT = 'https://fcm.googleapis.com/fcm/send/seimba-stage10-endpoint';

    private const P256DH = 'BP83wiFjhBnLolczizjhcMPawHoTJ41Lmuz_rN5B6DSG4tqz4g7OxODMsNIgSyAl_l2KDFGKYZRKWnWmmCqWHZA';

    private const AUTH = '7sSTb63M48m_XJbhBemJbg';

    private const VAPID_PUBLIC = 'BDb78121IK28Tj854sYWm6widg2i_z4uPACGnZRE8n4XgFbuxjq1nodanCkeb642vCO_nWZ02cMJ2bYCaJI818c';

    private const VAPID_PRIVATE = 'K_ZTx9jftnXow1gkQFhionIsObyWHU2SybnpMs3fR0E';

    private function reminders(): ReminderService
    {
        return app(ReminderService::class);
    }

    /**
     * @param  array<string, bool>  $enabled
     * @return array<string, bool>
     */
    private function categories(array $enabled = []): array
    {
        $categories = array_fill_keys(PreferenceService::REMINDER_CATEGORIES, false);

        foreach ($enabled as $key => $value) {
            $categories[$key] = $value;
        }

        return $categories;
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @param  array<string, bool>  $enabledCategories
     */
    private function userWithPreferences(
        array $overrides = [],
        array $enabledCategories = [],
    ): User {
        $user = User::factory()->create();

        $defaults = [
            'timezone' => 'Asia/Jakarta',
            'notifications' => true,
            'reminder_enabled' => true,
            'daily_check_in_time' => '08:00',
            'preferred_break_duration' => 5,
            'quiet_hours_enabled' => false,
            'quiet_hours_start' => '22:00',
            'quiet_hours_end' => '07:00',
            'daily_reminder_limit' => 5,
            'reminder_categories' => $this->categories($enabledCategories),
        ];

        UserPreference::factory()->for($user)->create([
            'preferences' => array_merge($defaults, $overrides),
        ]);

        return $user;
    }

    private function runAt(User $user, string $moment, string $timezone = 'Asia/Jakarta'): array
    {
        return $this->reminders()->sendDueFor(
            $user,
            CarbonImmutable::parse($moment, $timezone),
        );
    }

    public function test_mood_reminder_is_skipped_when_check_in_category_is_disabled(): void
    {
        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '00:00'],
            ['daily_check_in' => false],
        );

        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
        $this->assertSame(0, $user->notifications()->count());
        $this->assertSame(0, $user->reminderDeliveries()->count());
    }

    public function test_task_with_only_a_schedule_gets_a_schedule_reminder_without_inventing_a_deadline(): void
    {
        $user = $this->userWithPreferences(
            [],
            ['upcoming_tasks' => true],
        );

        $task = Task::factory()->for($user)->create([
            'title' => 'Latihan presentasi',
            'due_at' => null,
            'scheduled_start_at' => CarbonImmutable::parse('2026-12-14 10:00:00', 'Asia/Jakarta'),
        ]);

        $unscheduled = Task::factory()->for($user)->create([
            'title' => 'Tanpa jadwal',
            'due_at' => null,
            'scheduled_start_at' => null,
        ]);

        $sent = $this->runAt($user, '2026-12-14 09:00:00');

        $this->assertSame(['task-upcoming:'.$task->id.':2026-12-14'], $sent);
        $this->assertSame(1, $user->notifications()->count());

        $data = $user->notifications()->firstOrFail()->data;
        $this->assertSame('Tugas terjadwal mendekati waktu', $data['title']);
        $this->assertStringContainsString('dijadwalkan', $data['message']);
        $this->assertStringNotContainsString('tenggat', strtolower($data['message']));
        $this->assertStringNotContainsString((string) $unscheduled->title, (string) $data['message']);
    }

    public function test_past_schedule_without_deadline_is_not_reported_as_overdue(): void
    {
        $user = $this->userWithPreferences(
            [],
            ['overdue_tasks' => true],
        );

        Task::factory()->for($user)->create([
            'title' => 'Tanpa tenggat',
            'due_at' => null,
            'scheduled_start_at' => CarbonImmutable::parse('2026-12-13 08:00:00', 'Asia/Jakarta'),
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
        $this->assertSame(0, $user->notifications()->count());
    }

    public function test_pending_task_with_completed_at_is_not_reminded(): void
    {
        $user = $this->userWithPreferences(
            [],
            ['upcoming_tasks' => true, 'overdue_tasks' => true],
        );

        Task::factory()->for($user)->create([
            'status' => TaskStatus::Pending->value,
            'completed_at' => CarbonImmutable::parse('2026-12-14 08:00:00', 'Asia/Jakarta'),
            'due_at' => CarbonImmutable::parse('2026-12-13 08:00:00', 'Asia/Jakarta'),
        ]);

        $this->assertSame([], $this->runAt($user, '2026-12-14 09:00:00'));
    }

    public function test_only_one_highest_priority_reminder_is_selected_per_run(): void
    {
        config()->set('reminders.max_per_run', 1);

        $user = $this->userWithPreferences(
            [],
            ['upcoming_tasks' => true, 'overdue_tasks' => true],
        );

        $upcomingLow = Task::factory()->for($user)->create([
            'priority' => TaskPriority::Low->value,
            'due_at' => CarbonImmutable::parse('2026-12-14 10:00:00', 'Asia/Jakarta'),
        ]);

        $overdueLow = Task::factory()->for($user)->create([
            'priority' => TaskPriority::Low->value,
            'due_at' => CarbonImmutable::parse('2026-12-14 07:00:00', 'Asia/Jakarta'),
        ]);

        $overdueHigh = Task::factory()->for($user)->create([
            'priority' => TaskPriority::High->value,
            'due_at' => CarbonImmutable::parse('2026-12-14 08:00:00', 'Asia/Jakarta'),
        ]);

        $result = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        );

        $this->assertSame(
            ['task-overdue:'.$overdueHigh->id.':2026-12-14'],
            $result['sent'],
        );
        $this->assertCount(1, $result['selected']);
        $this->assertSame($overdueHigh->id, $result['selected'][0]['referenceId']);

        $skippedKeys = array_column($result['skipped'], 'dedupeKey');
        $this->assertContains('task-overdue:'.$overdueLow->id.':2026-12-14', $skippedKeys);
        $this->assertContains('task-upcoming:'.$upcomingLow->id.':2026-12-14', $skippedKeys);
        $this->assertSame(1, $user->notifications()->count());
        $this->assertSame(1, $user->reminderDeliveries()->count());
    }

    public function test_task_reminders_never_include_another_users_tasks(): void
    {
        $owner = $this->userWithPreferences([], ['upcoming_tasks' => true]);
        $other = $this->userWithPreferences([], ['upcoming_tasks' => true]);

        Task::factory()->for($other)->create([
            'title' => 'Rahasia pengguna lain',
            'due_at' => CarbonImmutable::parse('2026-12-14 10:00:00', 'Asia/Jakarta'),
        ]);

        $this->assertSame([], $this->runAt($owner, '2026-12-14 09:00:00'));
        $this->assertSame(0, $owner->notifications()->count());
        $this->assertSame(0, $owner->reminderDeliveries()->count());

        $this->assertCount(1, $this->runAt($other, '2026-12-14 09:00:00'));
    }

    public function test_daily_frequency_limit_caps_reminders_and_resets_on_next_local_day(): void
    {
        config()->set('reminders.max_per_run', 1);

        $user = $this->userWithPreferences(
            ['daily_reminder_limit' => 1, 'daily_check_in_time' => '00:00'],
            ['daily_check_in' => true, 'overdue_tasks' => true],
        );

        $task = Task::factory()->for($user)->create([
            'priority' => TaskPriority::High->value,
            'due_at' => CarbonImmutable::parse('2026-12-13 08:00:00', 'Asia/Jakarta'),
        ]);

        $first = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        );
        $this->assertSame(
            ['task-overdue:'.$task->id.':2026-12-14'],
            $first['sent'],
        );

        $second = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 18:00:00', 'Asia/Jakarta'),
        );
        $this->assertSame([], $second['sent']);
        $frequencySkipped = collect($second['skipped'])
            ->firstWhere('dedupeKey', 'daily-check-in:2026-12-14');
        $this->assertIsArray($frequencySkipped);
        $this->assertSame('frequency_limit', $frequencySkipped['reason']);
        $this->assertSame(1, $user->notifications()->count());

        $nextDay = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-15 09:00:00', 'Asia/Jakarta'),
        );
        $this->assertCount(1, $nextDay['sent']);
        $this->assertSame(2, $user->notifications()->count());
        $this->assertSame(2, $user->reminderDeliveries()->count());
    }

    public function test_overnight_quiet_hours_suppress_reminders_until_the_end_time(): void
    {
        $user = $this->userWithPreferences(
            [
                'daily_check_in_time' => '00:00',
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '22:00',
                'quiet_hours_end' => '07:00',
            ],
            ['daily_check_in' => true],
        );

        $this->assertSame([], $this->runAt($user, '2026-12-14 23:30:00'));
        $this->assertSame([], $this->runAt($user, '2026-12-15 06:59:00'));
        $this->assertSame(0, $user->notifications()->count());

        $result = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-15 07:00:00', 'Asia/Jakarta'),
        );
        $this->assertSame(['daily-check-in:2026-12-15'], $result['sent']);
    }

    public function test_same_day_quiet_hours_use_start_inclusive_and_end_exclusive(): void
    {
        $user = $this->userWithPreferences(
            [
                'daily_check_in_time' => '08:00',
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '12:00',
                'quiet_hours_end' => '14:00',
            ],
            ['daily_check_in' => true],
        );

        $during = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 12:00:00', 'Asia/Jakarta'),
        );
        $this->assertTrue($during['quietHours']);
        $this->assertSame([], $during['sent']);

        $after = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 14:00:00', 'Asia/Jakarta'),
        );
        $this->assertFalse($after['quietHours']);
        $this->assertSame(['daily-check-in:2026-12-14'], $after['sent']);
    }

    public function test_corrupt_quiet_hour_values_fall_back_safely(): void
    {
        $user = $this->userWithPreferences(
            [
                'daily_check_in_time' => '00:00',
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => 'not-a-time',
                'quiet_hours_end' => '',
            ],
            ['daily_check_in' => true],
        );

        $quiet = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 22:30:00', 'Asia/Jakarta'),
        );
        $this->assertTrue($quiet['quietHours']);
        $this->assertSame([], $quiet['sent']);

        $daytime = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-15 12:00:00', 'Asia/Jakarta'),
        );
        $this->assertFalse($daytime['quietHours']);
        $this->assertSame(['daily-check-in:2026-12-15'], $daytime['sent']);
    }

    public function test_reminder_evaluation_uses_each_users_local_time_and_date(): void
    {
        $tokyo = $this->userWithPreferences(
            ['timezone' => 'Asia/Tokyo', 'daily_check_in_time' => '08:00'],
            ['daily_check_in' => true],
        );
        $losAngeles = $this->userWithPreferences(
            ['timezone' => 'America/Los_Angeles', 'daily_check_in_time' => '16:00'],
            ['daily_check_in' => true],
        );

        // 2026-12-14 23:30 UTC is 08:30 on Dec 15 in Tokyo and 15:30 on Dec 14
        // in Los Angeles. The first user is due; the second is not yet due.
        $moment = CarbonImmutable::parse('2026-12-14 23:30:00', 'UTC');

        $tokyoResult = $this->reminders()->evaluateFor($tokyo, $moment);
        $this->assertSame('2026-12-15', $tokyoResult['localDate']);
        $this->assertSame('08:30', $tokyoResult['localTime']);
        $this->assertSame(['daily-check-in:2026-12-15'], $tokyoResult['sent']);

        $laResult = $this->reminders()->evaluateFor($losAngeles, $moment);
        $this->assertSame('2026-12-14', $laResult['localDate']);
        $this->assertSame('15:30', $laResult['localTime']);
        $this->assertSame([], $laResult['sent']);
    }

    public function test_existing_check_in_is_matched_against_the_users_local_date(): void
    {
        $tokyo = $this->userWithPreferences(
            ['timezone' => 'Asia/Tokyo', 'daily_check_in_time' => '08:00'],
            ['daily_check_in' => true],
        );
        $losAngeles = $this->userWithPreferences(
            ['timezone' => 'America/Los_Angeles', 'daily_check_in_time' => '08:00'],
            ['daily_check_in' => true],
        );

        $moment = CarbonImmutable::parse('2026-12-14 23:30:00', 'UTC');

        // Tokyo's local date is Dec 15; Los Angeles' local date is Dec 14.
        DailyCheckIn::factory()->for($tokyo)->create(['check_in_date' => '2026-12-15']);
        DailyCheckIn::factory()->for($losAngeles)->create(['check_in_date' => '2026-12-15']);

        $this->assertSame([], $this->reminders()->evaluateFor($tokyo, $moment)['sent']);
        $this->assertSame(
            ['daily-check-in:2026-12-14'],
            $this->reminders()->evaluateFor($losAngeles, $moment)['sent'],
        );
    }

    public function test_dst_transition_uses_the_correct_local_day_and_time(): void
    {
        $user = $this->userWithPreferences(
            ['timezone' => 'America/New_York', 'daily_check_in_time' => '08:00'],
            ['daily_check_in' => true],
        );

        // 2026-03-08 is the US spring-forward date: 11:30 UTC is 07:30 EDT.
        $before = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-03-08 11:30:00', 'UTC'),
        );
        $this->assertSame('2026-03-08', $before['localDate']);
        $this->assertSame('07:30', $before['localTime']);
        $this->assertSame([], $before['sent']);

        $due = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-03-08 12:30:00', 'UTC'),
        );
        $this->assertSame('08:30', $due['localTime']);
        $this->assertSame(['daily-check-in:2026-03-08'], $due['sent']);
    }

    public function test_quiet_hours_are_evaluated_in_the_users_local_timezone(): void
    {
        $user = $this->userWithPreferences(
            [
                'timezone' => 'America/Los_Angeles',
                'daily_check_in_time' => '00:00',
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '22:00',
                'quiet_hours_end' => '07:00',
            ],
            ['daily_check_in' => true],
        );

        $quiet = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-15 06:30:00', 'UTC'),
        );
        $this->assertSame('22:30', $quiet['localTime']);
        $this->assertTrue($quiet['quietHours']);
        $this->assertSame([], $quiet['sent']);

        $awake = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 16:00:00', 'UTC'),
        );
        $this->assertSame('08:00', $awake['localTime']);
        $this->assertFalse($awake['quietHours']);
        $this->assertSame(['daily-check-in:2026-12-14'], $awake['sent']);
    }

    public function test_different_reminder_types_have_independent_dedupe_and_are_not_blocked(): void
    {
        config()->set('reminders.max_per_run', 1);

        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '08:00'],
            ['daily_check_in' => true, 'upcoming_tasks' => true],
        );

        $task = Task::factory()->for($user)->create([
            'due_at' => CarbonImmutable::parse('2026-12-14 10:00:00', 'Asia/Jakarta'),
        ]);

        $moment = CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta');

        $first = $this->reminders()->evaluateFor($user, $moment);
        $this->assertSame(['task-upcoming:'.$task->id.':2026-12-14'], $first['sent']);

        $second = $this->reminders()->evaluateFor($user, $moment);
        $this->assertSame(['daily-check-in:2026-12-14'], $second['sent']);

        $third = $this->reminders()->evaluateFor($user, $moment);
        $this->assertSame([], $third['sent']);
        $this->assertSame(2, $user->notifications()->count());
        $this->assertSame(2, $user->reminderDeliveries()->count());
        $this->assertSame(
            ['task-upcoming:'.$task->id.':2026-12-14', 'daily-check-in:2026-12-14'],
            $user->reminderDeliveries()->orderBy('id')->pluck('deduplication_key')->all(),
        );
    }

    public function test_existing_delivery_record_blocks_duplicate_and_database_enforces_uniqueness(): void
    {
        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '08:00'],
            ['daily_check_in' => true],
        );
        $other = $this->userWithPreferences(
            ['daily_check_in_time' => '08:00'],
            ['daily_check_in' => true],
        );

        ReminderDelivery::query()->create([
            'user_id' => $user->id,
            'reminder_type' => 'check_in',
            'scheduled_for' => CarbonImmutable::parse('2026-12-14 08:00:00', 'Asia/Jakarta'),
            'sent_at' => CarbonImmutable::parse('2026-12-14 08:05:00', 'Asia/Jakarta'),
            'deduplication_key' => 'daily-check-in:2026-12-14',
        ]);

        $result = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        );
        $this->assertSame([], $result['sent']);
        $this->assertSame('duplicate', $result['skipped'][0]['reason']);
        $this->assertSame(0, $user->notifications()->count());

        // Another user may use the same dedupe key; uniqueness is per user.
        ReminderDelivery::query()->create([
            'user_id' => $other->id,
            'reminder_type' => 'check_in',
            'sent_at' => CarbonImmutable::parse('2026-12-14 08:05:00', 'Asia/Jakarta'),
            'deduplication_key' => 'daily-check-in:2026-12-14',
        ]);

        $this->expectException(UniqueConstraintViolationException::class);

        ReminderDelivery::query()->create([
            'user_id' => $user->id,
            'reminder_type' => 'check_in',
            'sent_at' => CarbonImmutable::parse('2026-12-14 08:06:00', 'Asia/Jakarta'),
            'deduplication_key' => 'daily-check-in:2026-12-14',
        ]);
    }

    public function test_dry_run_makes_no_writes_and_command_alias_supports_dry_run(): void
    {
        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '00:00'],
            ['daily_check_in' => true],
        );

        $preview = $this->reminders()->evaluateFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
            true,
        );

        $this->assertTrue($preview['dryRun']);
        $this->assertSame([], $preview['sent']);
        $this->assertCount(1, $preview['selected']);
        $this->assertSame(0, $user->notifications()->count());
        $this->assertSame(0, $user->reminderDeliveries()->count());

        $this->artisan('reminders:evaluate', [
            '--user' => $user->id,
            '--dry-run' => true,
        ])
            ->expectsOutputToContain('Dry run: 1 reminder(s) would be sent.')
            ->assertSuccessful();

        $this->assertSame(0, $user->notifications()->count());
        $this->assertSame(0, $user->reminderDeliveries()->count());

        $this->artisan('reminders:evaluate', ['--user' => $user->id])
            ->expectsOutputToContain('Sent 1 reminder(s).')
            ->assertSuccessful();

        $this->assertSame(1, $user->notifications()->count());
        $this->assertSame(1, $user->reminderDeliveries()->count());

        // Re-running the command must not duplicate the reminder.
        $this->artisan('reminders:evaluate', ['--user' => $user->id])
            ->expectsOutputToContain('Sent 0 reminder(s).')
            ->assertSuccessful();

        $this->assertSame(1, $user->notifications()->count());
        $this->assertSame(1, $user->reminderDeliveries()->count());
    }

    public function test_push_delivery_is_generic_and_failure_keeps_the_database_notification(): void
    {
        config()->set('services.webpush.public_key', self::VAPID_PUBLIC);
        config()->set('services.webpush.private_key', self::VAPID_PRIVATE);
        config()->set('services.webpush.subject', 'mailto:test@example.com');
        config()->set('services.webpush.max_failures', 5);

        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '00:00'],
            ['daily_check_in' => true],
        );

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
            'content_encoding' => 'aes128gcm',
        ]);

        $client = new SmartReminderRecordingHttpClient(201, new RuntimeException('push timeout'));
        $service = new WebPushService(app(PreferenceService::class), $client);
        $this->app->instance(WebPushService::class, $service);

        $sent = $this->reminders()->sendDueFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        );

        $this->assertSame(['daily-check-in:2026-12-14'], $sent);
        $this->assertSame(1, $user->notifications()->count());
        $this->assertSame(1, $user->reminderDeliveries()->count());
        $this->assertCount(1, $client->requests);

        $data = $user->notifications()->firstOrFail()->data;
        $notification = new SeimbaNotification(
            category: NotificationCategory::CheckIns,
            title: (string) $data['title'],
            message: (string) $data['message'],
            actionUrl: (string) $data['actionUrl'],
            dedupeKey: (string) $data['dedupeKey'],
        );
        $notification->id = 'stage10-test';

        $push = $service->payloadFor($notification);
        $encoded = (string) json_encode($push);

        $this->assertSame('SEIMBA', $push['title']);
        $this->assertSame(
            'Ada pengingat baru di SEIMBA. Buka aplikasi untuk melihat detail.',
            $push['body'],
        );
        $this->assertSame('/mood-energy', $push['url']);
        $this->assertStringNotContainsString('check-in', strtolower($push['body']));
        $this->assertStringNotContainsString('mood', strtolower($push['body']));
        $this->assertStringNotContainsString('check-in', $encoded);
        $this->assertStringNotContainsString('energi', strtolower($encoded));
        $this->assertStringNotContainsString((string) $data['message'], $encoded);
    }

    public function test_missing_vapid_configuration_still_creates_database_notification_without_push_request(): void
    {
        config()->set('services.webpush.public_key', null);
        config()->set('services.webpush.private_key', null);
        config()->set('services.webpush.subject', null);

        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '00:00'],
            ['daily_check_in' => true],
        );

        PushSubscription::create([
            'user_id' => $user->id,
            'endpoint_hash' => PushSubscription::hashEndpoint(self::ENDPOINT),
            'endpoint' => self::ENDPOINT,
            'public_key' => self::P256DH,
            'auth_token' => self::AUTH,
            'content_encoding' => 'aes128gcm',
        ]);

        $client = new SmartReminderRecordingHttpClient(201);
        $service = new WebPushService(app(PreferenceService::class), $client);
        $this->app->instance(WebPushService::class, $service);

        $this->reminders()->sendDueFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        );

        $this->assertSame(1, $user->notifications()->count());
        $this->assertCount(0, $client->requests);
    }

    public function test_notification_payloads_hide_dedupe_keys_and_use_safe_internal_links(): void
    {
        $user = $this->userWithPreferences(
            ['daily_check_in_time' => '08:00'],
            ['daily_check_in' => true, 'upcoming_tasks' => true],
        );

        $task = Task::factory()->for($user)->create([
            'title' => 'Tugas sensitif',
            'due_at' => CarbonImmutable::parse('2026-12-14 10:00:00', 'Asia/Jakarta'),
        ]);

        config()->set('reminders.max_per_run', 2);

        $this->reminders()->sendDueFor(
            $user,
            CarbonImmutable::parse('2026-12-14 09:00:00', 'Asia/Jakarta'),
        );

        $listing = app(NotificationService::class)->listFor($user);
        $byTitle = collect($listing['items'])->keyBy('title');

        $moodItem = $byTitle->get('Waktunya check-in hari ini');
        $this->assertIsArray($moodItem);
        $this->assertSame('/mood-energy', $moodItem['actionUrl']);
        $this->assertArrayNotHasKey('dedupeKey', $moodItem);

        $taskItem = $byTitle->get('Tugas mendekati tenggat');
        $this->assertIsArray($taskItem);
        $this->assertSame('/task-planner', $taskItem['actionUrl']);
        $this->assertArrayNotHasKey('dedupeKey', $taskItem);
        $this->assertStringNotContainsString('https://', (string) json_encode($listing));
        $this->assertStringNotContainsString('//evil', (string) json_encode($listing));

        // Deleting the referenced task must leave the notification usable as a
        // generic link to the task planner list, never a broken detail URL.
        $task->delete();
        $afterDelete = app(NotificationService::class)->listFor($user);
        $taskItemAfter = collect($afterDelete['items'])
            ->firstWhere('category', 'tasks');
        $this->assertIsArray($taskItemAfter);
        $this->assertSame('/task-planner', $taskItemAfter['actionUrl']);
    }

    public function test_notification_service_rejects_external_and_unsafe_action_urls(): void
    {
        $user = User::factory()->create();
        $service = app(NotificationService::class);

        foreach ([
            'https://evil.example/phish',
            '//evil.example/phish',
            '/\\evil.example',
            "/task-planner\nSet-Cookie: x",
            'javascript:alert(1)',
        ] as $index => $url) {
            $service->sendOnce(
                $user,
                'unsafe-url-'.$index,
                NotificationCategory::System,
                'Pesan uji',
                'Isi pesan uji.',
                $url,
            );
        }

        $notifications = $user->notifications()->get();
        $this->assertCount(5, $notifications);
        foreach ($notifications as $notification) {
            $this->assertNull($notification->data['actionUrl'] ?? null);
        }

        $listing = $service->listFor($user);
        foreach ($listing['items'] as $item) {
            $this->assertSame('/task-planner', $item['actionUrl']);
        }
        $encoded = (string) json_encode($listing);
        $this->assertStringNotContainsString('evil.example', $encoded);
        $this->assertStringNotContainsString('javascript:', $encoded);
    }

    public function test_quiet_hour_preferences_validation_and_persistence(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->patch(route('preferences.update'), [
                'quiet_hours_enabled' => true,
                'quiet_hours_start' => '23:00',
                'quiet_hours_end' => '06:30',
                'daily_reminder_limit' => 3,
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect();

        $preferences = $user->preferences()->firstOrFail()->preferences;
        $this->assertTrue($preferences['quiet_hours_enabled']);
        $this->assertSame('23:00', $preferences['quiet_hours_start']);
        $this->assertSame('06:30', $preferences['quiet_hours_end']);
        $this->assertSame(3, $preferences['daily_reminder_limit']);

        $this->actingAs($user)
            ->patchJson(route('preferences.update'), [
                'quiet_hours_start' => '25:00',
                'quiet_hours_end' => 'noon',
                'daily_reminder_limit' => 0,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors([
                'quiet_hours_start',
                'quiet_hours_end',
                'daily_reminder_limit',
            ]);

        $this->assertSame(
            $preferences,
            $user->preferences()->firstOrFail()->preferences,
        );
    }
}

class SmartReminderRecordingHttpClient implements ClientInterface
{
    /** @var list<RequestInterface> */
    public array $requests = [];

    public function __construct(
        private readonly int $status,
        private readonly ?\Throwable $exception = null,
    ) {}

    public function sendRequest(RequestInterface $request): ResponseInterface
    {
        $this->requests[] = $request;

        if ($this->exception !== null) {
            throw $this->exception;
        }

        return new Response($this->status);
    }
}
