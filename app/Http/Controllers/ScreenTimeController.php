<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreScreenTimeActivityRequest;
use App\Http\Requests\StoreScreenTimeRequest;
use App\Http\Requests\UpdateScreenTimeRequest;
use App\Models\ScreenTimeEntry;
use App\Services\ScreenTimeActivityService;
use App\Services\ScreenTimeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScreenTimeController extends Controller
{
    public function __construct(
        private readonly ScreenTimeService $screenTime,
        private readonly ScreenTimeActivityService $activity,
    ) {}

    public function index(Request $request): Response
    {
        return Inertia::render('screen-time', $this->screenTime->pageData($request->user()));
    }

    public function store(StoreScreenTimeRequest $request): RedirectResponse
    {
        $this->screenTime->storeForUser($request->user(), $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data screen time berhasil disimpan.',
        ]);

        return back();
    }

    public function activity(StoreScreenTimeActivityRequest $request): JsonResponse
    {
        $result = $this->activity->record($request->user(), $request->validated());
        $chunk = $result['chunk'];

        return response()->json([
            'ok' => true,
            'duplicate' => $result['duplicate'],
            'chunk' => [
                'chunk_uuid' => $chunk->chunk_uuid,
                'started_at' => $chunk->started_at->toIso8601String(),
                'ended_at' => $chunk->ended_at->toIso8601String(),
                'duration_seconds' => $chunk->duration_seconds,
                'timezone' => $chunk->timezone,
                'recorded_date' => $chunk->recorded_date->toDateString(),
                'reason' => $chunk->reason,
            ],
        ], $result['duplicate'] ? 200 : 201);
    }

    public function update(
        UpdateScreenTimeRequest $request,
        ScreenTimeEntry $screenTime,
    ): RedirectResponse {
        $this->screenTime->updateEntry($screenTime, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data screen time berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(ScreenTimeEntry $screenTime): RedirectResponse
    {
        $this->authorize('delete', $screenTime);

        $this->screenTime->deleteEntry($screenTime);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data screen time berhasil dihapus.',
        ]);

        return back();
    }
}
