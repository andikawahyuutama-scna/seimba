<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePrivacyConsentRequest;
use App\Models\User;
use App\Models\UserDataConsent;
use App\Services\PrivacyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PrivacyController extends Controller
{
    public function __construct(private readonly PrivacyService $privacy) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'consents' => $this->privacy->consentStateFor($request->user()),
            'categories' => $this->privacy->categories(),
        ]);
    }

    public function update(
        UpdatePrivacyConsentRequest $request,
        string $category,
    ): JsonResponse {
        $consent = $this->privacy->setConsent(
            $request->user(),
            $category,
            $request->boolean('is_allowed'),
        );

        return response()->json([
            'consent' => $this->consentPayload($request->user(), $consent),
            'consents' => $this->privacy->consentStateFor($request->user()),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function consentPayload(User $user, UserDataConsent $consent): array
    {
        return [
            'category' => $consent->data_category,
            'allowed' => $this->privacy->isAllowed($user, $consent->data_category),
            'consentedAt' => $consent->consented_at?->toIso8601String(),
            'revokedAt' => $consent->revoked_at?->toIso8601String(),
        ];
    }
}
