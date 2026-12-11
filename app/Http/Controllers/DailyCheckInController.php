<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDailyCheckInRequest;
use App\Http\Resources\DailyCheckInResource;
use App\Http\Resources\TaskResource;
use App\Services\CheckInService;
use App\Services\RecommendationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DailyCheckInController extends Controller
{
    public function __construct(
        private readonly CheckInService $checkIns,
        private readonly RecommendationService $recommendations,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $todayCheckIn = $this->checkIns->today($user);
        $tasks = $user->tasks()->orderByDesc('created_at')->get();

        return Inertia::render('mood-energy', [
            'todayCheckIn' => $todayCheckIn
                ? (new DailyCheckInResource($todayCheckIn))->resolve()
                : null,
            'reflections' => DailyCheckInResource::collection(
                $this->checkIns->history($user),
            )->resolve(),
            'chart' => $this->checkIns->chartFor($user),
            'tasks' => TaskResource::collection($tasks)->resolve(),
            'totalTasks' => $tasks->count(),
            'completedTasks' => $tasks
                ->filter(fn ($task): bool => $task->status?->value === 'completed')
                ->count(),
        ]);
    }

    public function store(StoreDailyCheckInRequest $request): RedirectResponse
    {
        $user = $request->user();

        $this->checkIns->upsertToday($user, $request->validated());

        // Refresh recommendations so they reflect the latest condition.
        $this->recommendations->generate($user, force: true);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Refleksi harian berhasil disimpan.',
        ]);

        return back();
    }

    public function history(Request $request): Response
    {
        return Inertia::render('mood-energy-history', [
            'reflections' => DailyCheckInResource::collection(
                $this->checkIns->history($request->user()),
            )->resolve(),
        ]);
    }
}
