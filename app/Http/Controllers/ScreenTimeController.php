<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreScreenTimeRequest;
use App\Http\Requests\UpdateScreenTimeRequest;
use App\Models\ScreenTimeEntry;
use App\Services\ScreenTimeService;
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
