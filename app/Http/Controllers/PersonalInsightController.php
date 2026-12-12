<?php

namespace App\Http\Controllers;

use App\Http\Requests\PersonalInsightRequest;
use App\Services\PersonalInsightService;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class PersonalInsightController extends Controller
{
    public function __construct(private readonly PersonalInsightService $insights) {}

    public function index(PersonalInsightRequest $request): Response
    {
        return Inertia::render(
            'personal-insight',
            $this->insights->overviewFor(
                $request->user(),
                $request->startDate(),
                $request->endDate(),
            ),
        );
    }

    public function weekly(PersonalInsightRequest $request): JsonResponse
    {
        return response()->json(
            $this->insights->weeklyReportFor(
                $request->user(),
                $request->endDate(),
            ),
        );
    }
}
