<?php

namespace Tests\Feature;

use App\Enums\NotificationCategory;
use App\Models\User;
use App\Notifications\SeimbaNotification;
use App\Services\NotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Str;
use Tests\TestCase;

class NotificationCenterTest extends TestCase
{
    use RefreshDatabase;

    private function notify(User $user, string $title = 'Pengingat uji', string $dedupeKey = 'test-key'): DatabaseNotification
    {
        $user->notify(new SeimbaNotification(
            category: NotificationCategory::Tasks,
            title: $title,
            message: 'Pesan pengingat.',
            actionUrl: '/task-planner',
            icon: 'list-todo',
            dedupeKey: $dedupeKey,
        ));

        return $user->notifications()->latest()->firstOrFail();
    }

    public function test_guests_are_redirected_from_the_notification_center(): void
    {
        $this->get(route('notifications.index'))->assertRedirect(route('login'));
    }

    public function test_unverified_users_cannot_open_the_notification_center(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->get(route('notifications.index'))
            ->assertRedirect(route('verification.notice'));
    }

    public function test_user_sees_only_their_own_notifications(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $this->notify($user, 'Milik saya');
        $this->notify($other, 'Milik orang lain');

        $this->actingAs($user)
            ->get(route('notifications.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('notifications')
                ->has('notifications', 1)
                ->where('notifications.0.title', 'Milik saya')
                ->where('unreadCount', 1)
                ->where('total', 1));
    }

    public function test_notification_history_can_be_paginated_past_the_latest_two_hundred_items(): void
    {
        $user = User::factory()->create();

        for ($index = 1; $index <= 205; $index++) {
            $this->notify($user, "Notifikasi {$index}", "test-key-{$index}");
        }

        $this->actingAs($user)
            ->get(route('notifications.index', ['page' => 5]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications', 5)
                ->where('total', 205)
                ->where('currentPage', 5)
                ->where('lastPage', 5)
                ->where('categoryCounts.tasks', 205));
    }

    public function test_notification_payload_never_leaks_internal_fields(): void
    {
        $user = User::factory()->create();
        $this->notify($user);

        $this->actingAs($user)
            ->get(route('notifications.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications.0.id')
                ->has('notifications.0.title')
                ->has('notifications.0.message')
                ->has('notifications.0.category')
                ->has('notifications.0.isRead')
                ->missing('notifications.0.notifiable_type')
                ->missing('notifications.0.notifiable_id'));
    }

    public function test_categories_can_be_used_to_filter_notifications(): void
    {
        $user = User::factory()->create();

        $this->notify($user, 'Tugas', 'tasks-key');

        $user->notify(new SeimbaNotification(
            category: NotificationCategory::CheckIns,
            title: 'Check-in',
            message: 'Waktunya check-in.',
            dedupeKey: 'check-in-key',
        ));

        $this->actingAs($user)
            ->get(route('notifications.index', ['category' => 'check_ins']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications', 1)
                ->where('notifications.0.category', 'check_ins')
                ->where('categoryCounts.tasks', 1)
                ->where('categoryCounts.check_ins', 1)
                ->where('activeCategory', 'check_ins'));
    }

    public function test_notifications_without_a_category_are_grouped_as_system(): void
    {
        $user = User::factory()->create();

        $this->notify($user, 'Tugas', 'tasks-key');

        $user->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => SeimbaNotification::class,
            'data' => [
                'title' => 'Notifikasi lama',
                'message' => 'Dibuat sebelum kategori tersedia.',
                'actionUrl' => '/notifications',
                'icon' => 'bell',
            ],
        ]);

        $this->actingAs($user)
            ->get(route('notifications.index', ['category' => 'system']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications', 1)
                ->where('notifications.0.title', 'Notifikasi lama')
                ->where('notifications.0.category', 'system')
                ->where('categoryCounts.tasks', 1)
                ->where('categoryCounts.system', 1)
                ->where('total', 1)
                ->where('activeCategory', 'system'));

        $this->actingAs($user)
            ->get(route('notifications.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('notifications', 2)
                ->where('total', 2));
    }

    public function test_user_can_mark_a_notification_as_read(): void
    {
        $user = User::factory()->create();
        $notification = $this->notify($user);

        $this->assertNull($notification->read_at);

        $this->actingAs($user)
            ->patch(route('notifications.read', $notification))
            ->assertRedirect();

        $this->assertNotNull($notification->fresh()->read_at);
        $this->assertSame(0, app(NotificationService::class)->unreadCount($user));
    }

    public function test_user_can_mark_all_notifications_as_read(): void
    {
        $user = User::factory()->create();
        $this->notify($user, 'Pertama', 'first');
        $this->notify($user, 'Kedua', 'second');

        $this->actingAs($user)
            ->patch(route('notifications.read-all'))
            ->assertRedirect();

        $this->assertSame(0, $user->unreadNotifications()->count());
        $this->assertSame(2, $user->notifications()->count());
    }

    public function test_user_can_delete_their_own_notification(): void
    {
        $user = User::factory()->create();
        $notification = $this->notify($user);

        $this->actingAs($user)
            ->delete(route('notifications.destroy', $notification))
            ->assertRedirect();

        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);
    }

    public function test_user_cannot_read_or_delete_another_users_notification(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $notification = $this->notify($owner);

        $this->actingAs($intruder)
            ->patch(route('notifications.read', $notification))
            ->assertForbidden();

        $this->actingAs($intruder)
            ->delete(route('notifications.destroy', $notification))
            ->assertForbidden();

        $this->assertNull($notification->fresh()->read_at);
        $this->assertDatabaseHas('notifications', ['id' => $notification->id]);
    }

    public function test_notification_summary_is_shared_with_authenticated_pages(): void
    {
        $user = User::factory()->create();
        $this->notify($user);

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('notificationCenter.unreadCount', 1)
                ->has('notificationCenter.items', 1));
    }

    public function test_notification_summary_is_empty_for_guests(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('notificationCenter.unreadCount', 0)
                ->has('notificationCenter.items', 0));
    }

    public function test_send_once_prevents_duplicate_notifications(): void
    {
        $user = User::factory()->create();
        $service = app(NotificationService::class);

        $first = $service->sendOnce(
            $user,
            'dedupe-key',
            NotificationCategory::CheckIns,
            'Sekali saja',
            'Pesan.',
        );

        $second = $service->sendOnce(
            $user,
            'dedupe-key',
            NotificationCategory::CheckIns,
            'Sekali saja',
            'Pesan.',
        );

        $this->assertTrue($first);
        $this->assertFalse($second);
        $this->assertSame(1, $user->notifications()->count());
    }
}
