<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;

class RegisterResponse implements RegisterResponseContract
{
    /**
     * Log the freshly registered user out and send them to the login page.
     *
     * The account is created, but users must sign in explicitly instead of
     * being logged in automatically right after registration.
     *
     * @param  Request  $request
     */
    public function toResponse($request): JsonResponse|RedirectResponse
    {
        Auth::guard(config('fortify.guard'))->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        if ($request->wantsJson()) {
            return new JsonResponse([
                'message' => 'Akun berhasil dibuat. Silakan masuk.',
            ], 201);
        }

        return redirect()
            ->route('login')
            ->with('registered', true);
    }
}
