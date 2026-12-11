<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\TaskIndexRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Services\TaskService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class TaskController extends Controller
{
    public function __construct(private readonly TaskService $tasks) {}

    public function index(TaskIndexRequest $request): Response
    {
        $tasks = $this->tasks->listForUser($request->user(), $request->validated());

        return Inertia::render('task-planner', [
            'tasks' => TaskResource::collection($tasks)->resolve(),
            'filters' => $request->validated(),
        ]);
    }

    public function store(StoreTaskRequest $request): RedirectResponse
    {
        $this->tasks->createForUser($request->user(), $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tugas berhasil ditambahkan.',
        ]);

        return back();
    }

    public function update(UpdateTaskRequest $request, Task $task): RedirectResponse
    {
        $this->tasks->updateTask($task, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tugas berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Task $task): RedirectResponse
    {
        $this->authorize('delete', $task);

        $this->tasks->deleteTask($task);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tugas berhasil dihapus.',
        ]);

        return back();
    }

    public function toggle(Task $task): RedirectResponse
    {
        $this->authorize('toggle', $task);

        $this->tasks->toggleTask($task);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Status tugas diperbarui.',
        ]);

        return back();
    }
}
