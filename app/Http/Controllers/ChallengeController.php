<?php

namespace App\Http\Controllers;

use App\Http\Requests\RecordChallengeProgressRequest;
use App\Http\Requests\StartChallengeRequest;
use App\Http\Requests\UpdateUserChallengeRequest;
use App\Models\Challenge;
use App\Models\UserChallenge;
use App\Services\ChallengeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ChallengeController extends Controller
{
    public function __construct(private readonly ChallengeService $challenges) {}

    public function index(Request $request): Response
    {
        return Inertia::render(
            'digital-detox',
            $this->challenges->pageData($request->user()),
        );
    }

    public function start(StartChallengeRequest $request, Challenge $challenge): RedirectResponse
    {
        $this->challenges->start($request->user(), $challenge, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tantangan berhasil dimulai.',
        ]);

        return back();
    }

    public function update(UpdateUserChallengeRequest $request, UserChallenge $userChallenge): RedirectResponse
    {
        $this->challenges->updateTarget($userChallenge, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Target tantangan berhasil disimpan.',
        ]);

        return back();
    }

    public function progress(RecordChallengeProgressRequest $request, UserChallenge $userChallenge): RedirectResponse
    {
        $this->challenges->recordProgress(
            $userChallenge,
            $request->validated('progress_value'),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Progres tantangan berhasil diperbarui.',
        ]);

        return back();
    }

    public function complete(UserChallenge $userChallenge): RedirectResponse
    {
        $this->authorize('update', $userChallenge);

        $this->challenges->complete($userChallenge);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tantangan selesai. Reward poinmu sudah ditambahkan.',
        ]);

        return back();
    }
}
