<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdatePrivacyConsentRequest;
use App\Models\User;
use App\Models\UserDataConsent;
use App\Services\PersonalDataExportService;
use App\Services\PrivacyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PrivacyController extends Controller
{
    public function __construct(
        private readonly PrivacyService $privacy,
        private readonly PersonalDataExportService $export,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'consents' => $this->privacy->consentStateFor($request->user()),
            'categories' => $this->privacy->categories(),
        ]);
    }

    public function show(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('privacy', [
            'consents' => $this->privacy->consentStateFor($user),
            'categories' => $this->privacy->categoryDetails(),
            'aiConversationCount' => $user->aiConversations()->count(),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $user = $request->user();
        $filename = 'seimba-personal-data-'.today()->toDateString().'.json';

        return response()->json(
            $this->export->exportFor($user),
            200,
            [
                'Content-Disposition' => 'attachment; filename="'.$filename.'"',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'no-store, private',
                'Pragma' => 'no-cache',
            ],
            JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE,
        );
    }

    public function destroyAiConversations(Request $request): RedirectResponse
    {
        $user = $request->user();

        DB::transaction(function () use ($user): void {
            $user->aiConversations()->delete();
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Riwayat percakapan AI berhasil dihapus.',
        ]);

        return back();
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
            'label' => PrivacyService::CATEGORIES[$consent->data_category] ?? $consent->data_category,
            'description' => PrivacyService::DESCRIPTIONS[$consent->data_category] ?? '',
            'allowed' => $this->privacy->isAllowed($user, $consent->data_category),
            'consentedAt' => $consent->consented_at?->toIso8601String(),
            'revokedAt' => $consent->revoked_at?->toIso8601String(),
            'version' => $consent->consent_version,
        ];
    }
}
