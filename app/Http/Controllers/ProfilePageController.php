<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\PreferenceService;
use App\Services\PrivacyService;
use App\Services\ProfilePhotoService;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ProfilePageController extends Controller
{
    private const TIMEZONES = [
        'Asia/Jakarta' => 'WIB · Asia/Jakarta',
        'Asia/Makassar' => 'WITA · Asia/Makassar',
        'Asia/Jayapura' => 'WIT · Asia/Jayapura',
        'Asia/Singapore' => 'Singapura · Asia/Singapore',
        'Asia/Kuala_Lumpur' => 'Kuala Lumpur · Asia/Kuala_Lumpur',
        'Asia/Bangkok' => 'Bangkok · Asia/Bangkok',
        'Asia/Tokyo' => 'Tokyo · Asia/Tokyo',
        'Australia/Sydney' => 'Sydney · Australia/Sydney',
        'Europe/London' => 'London · Europe/London',
        'America/New_York' => 'New York · America/New_York',
        'America/Los_Angeles' => 'Los Angeles · America/Los_Angeles',
        'UTC' => 'UTC',
    ];

    public function __construct(
        private readonly PreferenceService $preferences,
        private readonly PrivacyService $privacy,
        private readonly ProfilePhotoService $photos,
    ) {}

    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $preferences = $this->preferences->for($user);
        unset($preferences['theme']);
        $timezone = $this->preferences->safeTimezone($preferences['timezone'] ?? null);
        $localToday = CarbonImmutable::now($timezone)->startOfDay();
        $joinedAt = $user->created_at !== null
            ? CarbonImmutable::parse($user->created_at)->setTimezone($timezone)
            : null;

        return Inertia::render('profile', [
            'profileDetails' => $this->preferences->profileDetailsFor($user, $preferences),
            'account' => [
                'name' => $user->name,
                'email' => $user->email,
                'avatarUrl' => $this->photos->urlFor($user),
                'joinedAt' => $user->created_at?->toIso8601String(),
                'joinedLabel' => $joinedAt !== null
                    ? $this->localized($joinedAt)->translatedFormat('F Y')
                    : null,
                'stats' => $this->statsFor($user, $localToday),
            ],
            'preferences' => $preferences,
            'privacy' => [
                'consents' => $this->privacy->consentStateFor($user),
                'categories' => $this->privacy->categoryDetails(),
            ],
            'options' => [
                'timezones' => $this->timezoneOptions($preferences),
                'reminderCategories' => [
                    ['value' => 'upcoming_tasks', 'label' => 'Tugas mendekati tenggat', 'description' => 'Pengingat 24 jam sebelum tenggat.'],
                    ['value' => 'overdue_tasks', 'label' => 'Tugas melewati tenggat', 'description' => 'Pengingat harian untuk tugas yang terlambat.'],
                    ['value' => 'daily_check_in', 'label' => 'Check-in harian', 'description' => 'Pengingat sesuai jam check-in pilihanmu.'],
                    ['value' => 'work_break', 'label' => 'Jeda kerja', 'description' => 'Saran jeda setelah satu blok fokus.'],
                    ['value' => 'screen_time', 'label' => 'Screen time', 'description' => 'Pengingat saat durasi layar melewati batas.'],
                    ['value' => 'digital_habits', 'label' => 'Kebiasaan digital', 'description' => 'Dorongan aktivitas offline di sore hari.'],
                    ['value' => 'weekly_insight', 'label' => 'Insight mingguan', 'description' => 'Rangkuman mingguan setiap Minggu malam.'],
                ],
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->getKey()),
            ],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'focus' => ['sometimes', 'nullable', 'string', 'max:255'],
            'goal' => ['sometimes', 'nullable', 'string', 'max:255'],
            'reminder_time' => ['sometimes', 'nullable', 'string', 'max:20'],
            'hobby' => ['sometimes', 'nullable', 'string', 'max:255'],
            'age' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:120'],
            'height' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:300'],
            'weight' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:500'],
        ]);

        $accountChanges = array_intersect_key(
            $validated,
            array_flip(['name', 'email']),
        );

        if ($accountChanges !== []) {
            $user->fill($accountChanges);
            $user->save();
        }

        $details = array_intersect_key(
            $validated,
            array_flip(PreferenceService::PROFILE_DETAIL_KEYS),
        );

        if ($details !== []) {
            $this->preferences->updateProfileDetails($user, $details);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Profil berhasil disimpan.',
        ]);

        return back();
    }

    private function localized(CarbonImmutable $date): CarbonImmutable
    {
        $localized = $date->locale('id');

        return is_string($localized) ? $date : $localized;
    }

    /**
     * Compute streak and 30-day consistency from one bounded query. Future
     * check-ins are excluded and the query is always scoped to the user.
     *
     * @return array{streakDays: int, consistency: int, challenges: int}
     */
    private function statsFor(User $user, CarbonImmutable $today): array
    {
        $dates = $user->dailyCheckIns()
            ->whereDate('check_in_date', '<=', $today->toDateString())
            ->orderByDesc('check_in_date')
            ->limit(400)
            ->get(['check_in_date'])
            ->map(fn ($checkIn): string => CarbonImmutable::parse($checkIn->check_in_date)->toDateString())
            ->unique()
            ->values();

        $dateSet = $dates->flip();
        $streak = 0;
        $cursor = $today;

        while ($dateSet->has($cursor->toDateString())) {
            $streak++;
            $cursor = $cursor->subDay();
        }

        $windowStart = $today->subDays(29)->toDateString();
        $windowEnd = $today->toDateString();
        $tracked = $dates
            ->filter(fn (string $date): bool => $date >= $windowStart && $date <= $windowEnd)
            ->count();

        return [
            'streakDays' => $streak,
            'consistency' => (int) max(0, min(100, round(($tracked / 30) * 100))),
            'challenges' => $user->userChallenges()
                ->where('status', 'completed')
                ->count(),
        ];
    }

    /**
     * @param  array<string, mixed>  $preferences
     * @return list<array{value: string, label: string}>
     */
    private function timezoneOptions(array $preferences): array
    {
        $options = self::TIMEZONES;
        $current = is_string($preferences['timezone'] ?? null)
            ? $preferences['timezone']
            : (string) config('app.timezone');

        if (! array_key_exists($current, $options)) {
            $options = [$current => $current] + $options;
        }

        $result = [];

        foreach ($options as $value => $label) {
            $result[] = [
                'value' => $value,
                'label' => $label,
            ];
        }

        return $result;
    }
}
