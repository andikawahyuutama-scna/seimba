<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePreferencesRequest;
use App\Services\PreferenceService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class PreferenceController extends Controller
{
    public function __construct(private readonly PreferenceService $preferences) {}

    public function update(UpdatePreferencesRequest $request): RedirectResponse
    {
        $this->preferences->updateFor($request->user(), $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Preferensi berhasil disimpan.',
        ]);

        return back();
    }
}
