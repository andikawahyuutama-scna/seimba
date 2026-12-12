<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserDataConsent;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PrivacyService
{
    /**
     * Categories that may be used as AI context. Anything not listed here is
     * never eligible, even when a consent row exists.
     */
    public const CATEGORIES = [
        'mood' => 'Mood & energi',
        'tasks' => 'Tugas',
        'screen_time' => 'Screen time',
        'detox' => 'Digital detox',
        'garden' => 'SEIMBA Garden',
        'recommendations' => 'Rekomendasi',
    ];

    /**
     * @return array<string, string>
     */
    public function categories(): array
    {
        return self::CATEGORIES;
    }

    /**
     * Consent is opt-in: a missing row, a revoked row, or a row without a
     * recorded consent timestamp is treated as denied.
     */
    public function isAllowed(User $user, string $category): bool
    {
        if (! array_key_exists($category, self::CATEGORIES)) {
            return false;
        }

        $consent = $user->userDataConsents()
            ->where('data_category', $category)
            ->first();

        return $this->recordAllows($consent);
    }

    /**
     * @return list<string>
     */
    public function allowedCategories(User $user): array
    {
        return $user->userDataConsents()
            ->get()
            ->filter(fn (UserDataConsent $consent): bool => $this->recordAllows($consent))
            ->pluck('data_category')
            ->filter(fn (mixed $category): bool => is_string($category)
                && array_key_exists($category, self::CATEGORIES))
            ->values()
            ->all();
    }

    /**
     * @return list<array{
     *     category: string,
     *     label: string,
     *     allowed: bool,
     *     consented_at: string|null,
     *     revoked_at: string|null
     * }>
     */
    public function consentStateFor(User $user): array
    {
        $records = $user->userDataConsents()
            ->get()
            ->keyBy('data_category');

        return collect(self::CATEGORIES)
            ->map(function (string $label, string $category) use ($records): array {
                $consent = $records->get($category);

                return [
                    'category' => $category,
                    'label' => $label,
                    'allowed' => $this->recordAllows($consent),
                    'consentedAt' => $consent?->consented_at?->toIso8601String(),
                    'revokedAt' => $consent?->revoked_at?->toIso8601String(),
                ];
            })
            ->values()
            ->all();
    }

    public function setConsent(
        User $user,
        string $category,
        bool $allowed,
        ?string $version = null,
    ): UserDataConsent {
        if (! array_key_exists($category, self::CATEGORIES)) {
            throw ValidationException::withMessages([
                'category' => 'Kategori data tidak dikenal.',
            ]);
        }

        return DB::transaction(function () use ($user, $category, $allowed, $version): UserDataConsent {
            $consent = $user->userDataConsents()->firstOrNew([
                'data_category' => $category,
            ]);

            if ($allowed) {
                $consent->is_allowed = true;
                $consent->consented_at = now();
                $consent->revoked_at = null;
                $consent->consent_version = $version
                    ?? (string) config('services.ai.consent_version', '2026-12');
            } else {
                $consent->is_allowed = false;
                $consent->revoked_at = now();
            }

            $consent->save();

            return $consent->refresh();
        });
    }

    public function revoke(User $user, string $category): UserDataConsent
    {
        return $this->setConsent($user, $category, false);
    }

    private function recordAllows(?UserDataConsent $consent): bool
    {
        return $consent !== null
            && $consent->is_allowed === true
            && $consent->consented_at !== null
            && $consent->revoked_at === null;
    }
}
