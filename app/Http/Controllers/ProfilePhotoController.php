<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateProfilePhotoRequest;
use App\Models\User;
use App\Services\ProfilePhotoService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfilePhotoController extends Controller
{
    public function __construct(private readonly ProfilePhotoService $photos) {}

    public function show(User $user): StreamedResponse
    {
        return $this->photos->response($user) ?? abort(404);
    }

    public function store(UpdateProfilePhotoRequest $request): RedirectResponse
    {
        $this->photos->store($request->user(), $request->file('photo'));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Foto profil berhasil disimpan.',
        ]);

        return back();
    }

    public function destroy(): RedirectResponse
    {
        $this->photos->delete(request()->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Foto profil berhasil dihapus.',
        ]);

        return back();
    }
}
