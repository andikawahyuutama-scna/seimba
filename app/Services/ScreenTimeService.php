<?php

namespace App\Services;

use App\Enums\ScreenTimeCategory;
use App\Http\Resources\ScreenTimeEntryResource;
use App\Models\ScreenTimeAppUsage;
use App\Models\ScreenTimeEntry;
use App\Models\User;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ScreenTimeService
{
    private const DEFAULT_LIMIT_MINUTES = 360;

    private const HISTORY_LIMIT = 30;

    /**
     * Build every prop required by the Screen Time page.
     *
     * @return array<string, mixed>
     */
    public function pageData(User $user): array
    {
        $today = today();
        $startDate = $today->copy()->subDays(29);

        $history = $user->screenTimeEntries()
            ->with('appUsages')
            ->orderByDesc('recorded_date')
            ->orderByDesc('id')
            ->limit(self::HISTORY_LIMIT)
            ->get();

        $entries = $user->screenTimeEntries()
            ->whereDate('recorded_date', '>=', $startDate->toDateString())
            ->whereDate('recorded_date', '<=', $today->toDateString())
            ->with('appUsages')
            ->orderBy('recorded_date')
            ->get();

        $activitySecondsByDate = $this->activitySecondsByDate($user, $startDate, $today);
        $dailyTotals = $this->dailyTotals($entries, $activitySecondsByDate);
        $sevenDays = $this->series($dailyTotals, $today, 7);
        $thirtyDays = $this->series($dailyTotals, $today, 30);
        $limit = $this->limitFor($user);

        $todayMinutes = (int) ($dailyTotals[$today->toDateString()] ?? 0);
        $yesterdayMinutes = (int) ($dailyTotals[$today->copy()->subDay()->toDateString()] ?? 0);
        $previousWeekMinutes = $this->periodTotal($dailyTotals, $today->copy()->subDays(13), $today->copy()->subDays(7));

        $todayEntry = $history->first(
            fn (ScreenTimeEntry $entry): bool => $entry->recorded_date->isSameDay($today),
        );

        return [
            'todayEntry' => $todayEntry
                ? (new ScreenTimeEntryResource($todayEntry))->resolve()
                : null,
            'history' => ScreenTimeEntryResource::collection($history)->resolve(),
            'summary' => [
                'todayMinutes' => $todayMinutes,
                'limitMinutes' => $limit,
                'remainingMinutes' => max(0, $limit - $todayMinutes),
                'overLimit' => $todayMinutes > $limit,
                'yesterdayMinutes' => $yesterdayMinutes,
                'todayChangePercent' => $this->percentChange($todayMinutes, $yesterdayMinutes),
                'average7' => $sevenDays['average'],
                'average30' => $thirtyDays['average'],
                'weekChangePercent' => $this->percentChange($sevenDays['total'], $previousWeekMinutes),
                'trackedDays7' => $this->trackedDays($dailyTotals, $today, 7),
                'trackedDays30' => $this->trackedDays($dailyTotals, $today, 30),
            ],
            'chart' => [
                'sevenDays' => $sevenDays,
                'thirtyDays' => $thirtyDays,
            ],
            'categories' => [
                'today' => $this->categoriesFor(
                    $this->entriesInPeriod($entries, $today, 1),
                    $this->activityMinutesForDate($activitySecondsByDate, $today),
                ),
                'sevenDays' => $this->categoriesFor(
                    $this->entriesInPeriod($entries, $today, 7),
                    $this->activityMinutesInPeriod($activitySecondsByDate, $today, 7),
                ),
                'thirtyDays' => $this->categoriesFor(
                    $entries,
                    $this->activityMinutesInPeriod($activitySecondsByDate, $today, 30),
                ),
            ],
            'categoryOptions' => collect(ScreenTimeCategory::cases())
                ->map(fn (ScreenTimeCategory $category): array => [
                    'value' => $category->value,
                    'label' => $category->label(),
                ])
                ->values()
                ->all(),
            'today' => $today->toDateString(),
            'timezone' => config('app.timezone'),
        ];
    }

    /**
     * Today's screen time summary used by the dashboard card.
     *
     * @return array{
     *     totalMinutes: int,
     *     limitMinutes: int,
     *     hasData: bool,
     *     byCategory: list<array{key: string, label: string, minutes: int}>
     * }
     */
    public function summaryForDate(User $user, ?CarbonInterface $date = null): array
    {
        $date ??= today();

        $entries = $user->screenTimeEntries()
            ->whereDate('recorded_date', $date->toDateString())
            ->with('appUsages')
            ->get();

        $activitySeconds = (int) $user->screenTimeActivityChunks()
            ->whereDate('recorded_date', $date->toDateString())
            ->sum('duration_seconds');

        $activityMinutes = $this->secondsToMinutes($activitySeconds);
        $breakdown = $this->groupedCategories($entries, $activityMinutes);

        return [
            'totalMinutes' => $breakdown['total'],
            'limitMinutes' => $this->limitFor($user),
            'hasData' => $entries->isNotEmpty() || $activitySeconds > 0,
            'byCategory' => array_values(collect($breakdown['groups'])
                ->map(fn (array $category): array => [
                    'key' => $category['key'],
                    'label' => $category['label'],
                    'minutes' => $category['minutes'],
                ])
                ->all()),
        ];
    }

    /**
     * Create or replace the user's entry for the selected day.
     *
     * @param  array<string, mixed>  $data
     */
    public function storeForUser(User $user, array $data): ScreenTimeEntry
    {
        $date = $this->resolveDate($data['recorded_date'] ?? null);

        return DB::transaction(function () use ($user, $data, $date): ScreenTimeEntry {
            $entry = $user->screenTimeEntries()
                ->whereDate('recorded_date', $date->toDateString())
                ->first();

            if ($entry === null) {
                $entry = $user->screenTimeEntries()->create([
                    'recorded_date' => $date->toDateString(),
                    'total_duration_minutes' => (int) $data['total_duration_minutes'],
                    'source_type' => 'manual',
                    'notes' => $data['notes'] ?? null,
                ]);
            } else {
                $entry->update([
                    'total_duration_minutes' => (int) $data['total_duration_minutes'],
                    'notes' => $data['notes'] ?? null,
                ]);
            }

            $this->replaceAppUsages($entry, $data['app_usages'] ?? []);

            return $entry->fresh(['appUsages']);
        });
    }

    /**
     * Update an existing entry while keeping one entry per user per day.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateEntry(ScreenTimeEntry $entry, array $data): ScreenTimeEntry
    {
        return DB::transaction(function () use ($entry, $data): ScreenTimeEntry {
            $date = array_key_exists('recorded_date', $data) && $data['recorded_date'] !== null
                ? $this->resolveDate($data['recorded_date'])
                : $entry->recorded_date->copy()->startOfDay();

            $conflict = ScreenTimeEntry::query()
                ->where('user_id', $entry->user_id)
                ->whereDate('recorded_date', $date->toDateString())
                ->whereKeyNot($entry->getKey())
                ->exists();

            if ($conflict) {
                throw ValidationException::withMessages([
                    'recorded_date' => 'Sudah ada catatan screen time pada tanggal tersebut.',
                ]);
            }

            $entry->update([
                'recorded_date' => $date->toDateString(),
                'total_duration_minutes' => array_key_exists('total_duration_minutes', $data)
                    ? (int) $data['total_duration_minutes']
                    : $entry->total_duration_minutes,
                'notes' => array_key_exists('notes', $data)
                    ? $data['notes']
                    : $entry->notes,
            ]);

            if (array_key_exists('app_usages', $data)) {
                $this->replaceAppUsages($entry, $data['app_usages'] ?? []);
            }

            return $entry->fresh(['appUsages']);
        });
    }

    public function deleteEntry(ScreenTimeEntry $entry): void
    {
        $entry->delete();
    }

    /**
     * @param  array<int, array<string, mixed>>  $usages
     */
    private function replaceAppUsages(ScreenTimeEntry $entry, array $usages): void
    {
        $entry->appUsages()->delete();

        $rows = collect($usages)
            ->map(fn (array $usage): array => [
                'app_name' => trim((string) $usage['app_name']),
                'category' => $this->normalizeCategory($usage['category'] ?? null),
                'duration_minutes' => (int) $usage['duration_minutes'],
            ])
            ->filter(fn (array $usage): bool => $usage['app_name'] !== '')
            ->values()
            ->all();

        if ($rows !== []) {
            $entry->appUsages()->createMany($rows);
        }
    }

    private function resolveDate(?string $value): CarbonInterface
    {
        if ($value === null || $value === '') {
            return today();
        }

        return CarbonImmutable::createFromFormat('Y-m-d', $value, config('app.timezone'))->startOfDay();
    }

    private function limitFor(User $user): int
    {
        $preferences = $user->preferences?->preferences ?? [];

        return array_key_exists('daily_screen_time_limit_minutes', $preferences)
            ? (int) $preferences['daily_screen_time_limit_minutes']
            : self::DEFAULT_LIMIT_MINUTES;
    }

    private function secondsToMinutes(int $seconds): int
    {
        if ($seconds <= 0) {
            return 0;
        }

        return intdiv($seconds, 60);
    }

    /**
     * @return array<string, int>
     */
    private function activitySecondsByDate(User $user, CarbonInterface $from, CarbonInterface $to): array
    {
        return $user->screenTimeActivityChunks()
            ->whereDate('recorded_date', '>=', $from->toDateString())
            ->whereDate('recorded_date', '<=', $to->toDateString())
            ->selectRaw('recorded_date, SUM(duration_seconds) as total_seconds')
            ->groupBy('recorded_date')
            ->pluck('total_seconds', 'recorded_date')
            ->mapWithKeys(fn (mixed $seconds, mixed $date): array => [
                CarbonImmutable::parse((string) $date)->toDateString() => (int) $seconds,
            ])
            ->all();
    }

    /**
     * @param  array<string, int>  $activitySecondsByDate
     */
    private function activityMinutesForDate(array $activitySecondsByDate, CarbonInterface $date): int
    {
        return $this->secondsToMinutes((int) ($activitySecondsByDate[$date->toDateString()] ?? 0));
    }

    /**
     * @param  array<string, int>  $activitySecondsByDate
     */
    private function activityMinutesInPeriod(array $activitySecondsByDate, CarbonInterface $today, int $days): int
    {
        $start = $today->copy()->subDays($days - 1);
        $totalSeconds = 0;

        for ($date = $start; $date->lte($today); $date = $date->addDay()) {
            $totalSeconds += (int) ($activitySecondsByDate[$date->toDateString()] ?? 0);
        }

        return $this->secondsToMinutes($totalSeconds);
    }

    /**
     * @param  Collection<int, ScreenTimeEntry>  $entries
     * @param  array<string, int>  $activitySecondsByDate
     * @return array<string, int>
     */
    private function dailyTotals(Collection $entries, array $activitySecondsByDate = []): array
    {
        $totals = $entries
            ->groupBy(fn (ScreenTimeEntry $entry): string => $entry->recorded_date->toDateString())
            ->map(fn (Collection $group): int => (int) $group->sum('total_duration_minutes'))
            ->all();

        foreach ($activitySecondsByDate as $dateKey => $seconds) {
            $activityMinutes = $this->secondsToMinutes((int) $seconds);

            if ($activityMinutes > 0) {
                $totals[$dateKey] = ($totals[$dateKey] ?? 0) + $activityMinutes;
            }
        }

        return $totals;
    }

    /**
     * @param  array<string, int>  $dailyTotals
     * @return array{
     *     labels: list<string>,
     *     dates: list<string>,
     *     values: list<int>,
     *     total: int,
     *     average: int,
     *     hasData: bool
     * }
     */
    private function series(array $dailyTotals, CarbonInterface $today, int $days): array
    {
        $labels = [];
        $dates = [];
        $values = [];

        for ($offset = $days - 1; $offset >= 0; $offset--) {
            $date = $today->copy()->subDays($offset);
            $key = $date->toDateString();

            $dates[] = $key;
            $labels[] = $days <= 7
                ? $date->locale('id')->translatedFormat('D')
                : $date->format('d/m');
            $values[] = (int) ($dailyTotals[$key] ?? 0);
        }

        $total = array_sum($values);

        return [
            'labels' => $labels,
            'dates' => $dates,
            'values' => $values,
            'total' => $total,
            'average' => (int) round($total / max($days, 1)),
            'hasData' => $total > 0,
        ];
    }

    /**
     * @param  array<string, int>  $dailyTotals
     */
    private function trackedDays(array $dailyTotals, CarbonInterface $today, int $days): int
    {
        $tracked = 0;

        for ($offset = 0; $offset < $days; $offset++) {
            $key = $today->copy()->subDays($offset)->toDateString();

            if (array_key_exists($key, $dailyTotals)) {
                $tracked++;
            }
        }

        return $tracked;
    }

    /**
     * @param  array<string, int>  $dailyTotals
     */
    private function periodTotal(array $dailyTotals, CarbonInterface $from, CarbonInterface $to): int
    {
        $total = 0;

        for ($date = $from->copy(); $date->lte($to); $date = $date->addDay()) {
            $total += (int) ($dailyTotals[$date->toDateString()] ?? 0);
        }

        return $total;
    }

    private function percentChange(int $current, int $previous): ?int
    {
        if ($previous <= 0) {
            return $current > 0 ? 100 : null;
        }

        return (int) round((($current - $previous) / $previous) * 100);
    }

    /**
     * @param  Collection<int, ScreenTimeEntry>  $entries
     * @return Collection<int, ScreenTimeEntry>
     */
    private function entriesInPeriod(Collection $entries, CarbonInterface $today, int $days): Collection
    {
        $start = $today->copy()->subDays($days - 1)->toDateString();
        $end = $today->toDateString();

        return $entries
            ->filter(function (ScreenTimeEntry $entry) use ($start, $end): bool {
                $date = $entry->recorded_date->toDateString();

                return $date >= $start && $date <= $end;
            })
            ->values();
    }

    /**
     * @param  Collection<int, ScreenTimeEntry>  $entries
     * @return list<array{key: string, label: string, minutes: int, percent: int}>
     */
    private function categoriesFor(Collection $entries, int $activityMinutes = 0): array
    {
        $breakdown = $this->groupedCategories($entries, $activityMinutes);
        $denominator = max($breakdown['total'], 1);

        return array_values(collect($breakdown['groups'])
            ->map(fn (array $category): array => [
                'key' => $category['key'],
                'label' => $category['label'],
                'minutes' => $category['minutes'],
                'percent' => (int) round(($category['minutes'] / $denominator) * 100),
            ])
            ->values()
            ->all());
    }

    /**
     * @param  Collection<int, ScreenTimeEntry>  $entries
     * @return array{
     *     total: int,
     *     groups: list<array{key: string, label: string, minutes: int}>
     * }
     */
    private function groupedCategories(Collection $entries, int $activityMinutes = 0): array
    {
        $entryTotal = (int) $entries->sum('total_duration_minutes');
        $effectiveTotal = $entryTotal + max(0, $activityMinutes);

        $groups = $entries
            ->flatMap(fn (ScreenTimeEntry $entry): Collection => $entry->appUsages)
            ->groupBy(fn (ScreenTimeAppUsage $usage): string => $this->normalizeCategory($usage->category))
            ->map(fn (Collection $usages, string $key): array => [
                'key' => $key,
                'label' => $this->categoryLabel($key),
                'minutes' => (int) $usages->sum('duration_minutes'),
            ])
            ->all();

        $usageTotal = array_sum(array_column($groups, 'minutes'));

        if ($effectiveTotal > $usageTotal) {
            $key = ScreenTimeCategory::Other->value;
            $groups[$key] ??= [
                'key' => $key,
                'label' => $this->categoryLabel($key),
                'minutes' => 0,
            ];
            $groups[$key]['minutes'] += $effectiveTotal - $usageTotal;
        }

        $groups = array_values(array_filter(
            $groups,
            fn (array $group): bool => $group['minutes'] > 0,
        ));

        usort(
            $groups,
            fn (array $first, array $second): int => $second['minutes'] <=> $first['minutes'],
        );

        return [
            'total' => max($effectiveTotal, $usageTotal),
            'groups' => $groups,
        ];
    }

    private function normalizeCategory(?string $category): string
    {
        if ($category === null || $category === '') {
            return ScreenTimeCategory::Other->value;
        }

        return $category;
    }

    private function categoryLabel(string $key): string
    {
        return ScreenTimeCategory::tryFrom($key)?->label()
            ?? ucfirst(str_replace('_', ' ', $key));
    }
}
