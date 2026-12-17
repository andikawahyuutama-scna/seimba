<?php

namespace Tests\Feature;

use App\Enums\TaskCategory;
use App\Enums\TaskPriority;
use App\Enums\TaskStatus;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TaskTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_a_task(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('tasks.store'), [
            'title' => 'Review materi biokimia',
            'description' => 'Baca bab 3 dan rangkum.',
            'category' => TaskCategory::Study->value,
            'priority' => TaskPriority::High->value,
            'scheduled_start_at' => now()->addHour()->format('Y-m-d\TH:i'),
            'due_at' => now()->addHours(2)->format('Y-m-d\TH:i'),
            'estimated_duration_minutes' => 60,
        ]);

        $response->assertRedirect();

        $this->assertDatabaseHas('tasks', [
            'user_id' => $user->id,
            'title' => 'Review materi biokimia',
            'category' => TaskCategory::Study->value,
            'priority' => TaskPriority::High->value,
            'status' => TaskStatus::Pending->value,
            'estimated_duration_minutes' => 60,
        ]);
    }

    public function test_user_can_update_their_task(): void
    {
        $user = User::factory()->create();
        $task = Task::factory()->for($user)->create([
            'title' => 'Judul lama',
        ]);

        $response = $this->actingAs($user)->patch(route('tasks.update', $task), [
            'title' => 'Judul baru',
            'category' => TaskCategory::Work->value,
            'priority' => TaskPriority::High->value,
            'estimated_duration_minutes' => 30,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'title' => 'Judul baru',
            'category' => TaskCategory::Work->value,
            'priority' => TaskPriority::High->value,
            'estimated_duration_minutes' => 30,
        ]);
    }

    public function test_user_can_delete_their_task(): void
    {
        $user = User::factory()->create();
        $task = Task::factory()->for($user)->create();

        $response = $this->actingAs($user)->delete(route('tasks.destroy', $task));

        $response->assertRedirect();
        $this->assertDatabaseMissing('tasks', ['id' => $task->id]);
    }

    public function test_user_can_complete_and_reopen_their_task(): void
    {
        $user = User::factory()->create();
        $task = Task::factory()->for($user)->create([
            'status' => TaskStatus::Pending,
            'completed_at' => null,
        ]);

        $this->actingAs($user)
            ->patch(route('tasks.toggle', $task))
            ->assertRedirect();

        $task->refresh();
        $this->assertSame(TaskStatus::Completed, $task->status);
        $this->assertNotNull($task->completed_at);

        $this->actingAs($user)
            ->patch(route('tasks.toggle', $task))
            ->assertRedirect();

        $task->refresh();
        $this->assertSame(TaskStatus::Pending, $task->status);
        $this->assertNull($task->completed_at);
    }

    public function test_user_cannot_access_another_users_task(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $task = Task::factory()->for($owner)->create();

        $this->actingAs($other)
            ->patch(route('tasks.update', $task), [
                'title' => 'Diambil alih',
            ])
            ->assertForbidden();

        $this->actingAs($other)
            ->delete(route('tasks.destroy', $task))
            ->assertForbidden();

        $this->actingAs($other)
            ->patch(route('tasks.toggle', $task))
            ->assertForbidden();

        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'user_id' => $owner->id,
            'title' => $task->title,
        ]);
    }

    public function test_partial_due_at_update_cannot_be_earlier_than_stored_start(): void
    {
        $user = User::factory()->create();
        $task = Task::factory()->for($user)->create([
            'title' => 'Tugas terjadwal',
            'scheduled_start_at' => today()->setTime(13, 0),
            'due_at' => today()->setTime(14, 0),
        ]);

        $this->actingAs($user)
            ->patch(route('tasks.update', $task), [
                'due_at' => today()->setTime(12, 0)->format('Y-m-d\TH:i'),
            ])
            ->assertSessionHasErrors('due_at');

        $this->actingAs($user)
            ->patch(route('tasks.update', $task), [
                'due_at' => today()->setTime(15, 0)->format('Y-m-d\TH:i'),
            ])
            ->assertSessionHasNoErrors();

        $this->assertTrue($task->fresh()->due_at->equalTo(today()->setTime(15, 0)));
    }

    public function test_task_index_only_returns_the_authenticated_users_tasks(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        Task::factory()->for($user)->create([
            'title' => 'Tugas milik saya',
            'description' => 'Catatan tugas',
            'category' => TaskCategory::Study,
            'priority' => TaskPriority::Medium,
            'scheduled_start_at' => today()->setTime(13, 0),
            'due_at' => today()->setTime(14, 0),
        ]);
        Task::factory()->for($other)->create(['title' => 'Tugas orang lain']);

        $this->actingAs($user)
            ->get(route('task-planner'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('task-planner')
                ->has('tasks', 1)
                ->where('tasks.0.title', 'Tugas milik saya')
                ->where('tasks.0.note', 'Catatan tugas')
                ->where('tasks.0.category', 'Study')
                ->where('tasks.0.priority', 'Sedang')
                ->where('tasks.0.done', false)
                ->where('tasks.0.date', today()->toDateString())
                ->where('tasks.0.startTime', '13:00')
                ->where('tasks.0.endTime', '14:00'));
    }
}
