<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreScreenTimeRequest;
use App\Http\Requests\UpdateScreenTimeRequest;
use App\Models\ScreenTimeEntry;
use App\Services\ScreenTimeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ScreenTimeController extends Controller
{
    public function __construct(private readonly ScreenTimeService $screenTime) {}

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

    public function beacon(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'recorded_date' => ['required', 'date'],
            'active_seconds' => ['required', 'integer', 'min:1', 'max:86400'],
            'reason' => ['nullable', 'string', 'in:hidden,pagehide,unmount'],
        ]);

        $addedMinutes = max(1, (int) round($validated['active_seconds'] / 60));

        $this->screenTime->addTrackedMinutes(
            $request->user(),
            $validated['recorded_date'],
            $addedMinutes,
        );

        return response()->json([
            'ok' => true,
            'added_minutes' => $addedMinutes,
        ]);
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
