<?php

namespace App\Http\Controllers;

use App\Http\Requests\PurchaseGardenItemRequest;
use App\Models\GardenItem;
use App\Services\GardenService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GardenController extends Controller
{
    public function __construct(private readonly GardenService $garden) {}

    public function index(Request $request): Response
    {
        return Inertia::render(
            'seimba-garden',
            $this->garden->pageData($request->user()),
        );
    }

    public function care(Request $request): RedirectResponse
    {
        $this->garden->care($request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Taman berhasil dirawat.',
        ]);

        return back();
    }

    public function purchase(PurchaseGardenItemRequest $request, GardenItem $gardenItem): RedirectResponse
    {
        $this->garden->purchase($request->user(), $gardenItem);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Item taman berhasil ditambahkan.',
        ]);

        return back();
    }
}
