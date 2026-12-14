<?php

namespace App\Services;

use App\Models\DailyCheckIn;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class CheckInService
{
    public const CHECK_IN_REWARD = 10;

    public function __construct(private readonly PointsService $points) {}

    public function today(User $user): ?DailyCheckIn
    {
        return $user->dailyCheckIns()
            ->whereDate('check_in_date', today()->toDateString())
            ->first();
    }

    /**
     * One check-in per user per date. Saving again updates the existing row.
     *
     * @param  array{mood_label: string, energy_level: int, focus_level: int, notes?: string|null}  $data
     */
    public function upsertToday(User $user, array $data): DailyCheckIn
    {
        return DB::transaction(function () use ($user, $data): DailyCheckIn {
            $checkIn = $user->dailyCheckIns()->updateOrCreate(
                ['check_in_date' => today()->startOfDay()],
                [
                    'mood_label' => $data['mood_label'],
                    'energy_level' => $data['energy_level'],
                    'focus_level' => $data['focus_level'],
                    'notes' => $data['notes'] ?? null,
                ],
            );

            $this->points->award(
                $user,
                self::CHECK_IN_REWARD,
                'check_in',
                $checkIn->id,
                'Reward check-in mood & energy',
            );

            return $checkIn;
        });
    }

    /**
     * @return Collection<int, DailyCheckIn>
     */
    public function history(User $user): Collection
    {
        return $user->dailyCheckIns()
            ->orderByDesc('check_in_date')
            ->orderByDesc('updated_at')
            ->get();
    }

    /**
     * @return Collection<int, DailyCheckIn>
     */
    public function recent(User $user, int $days = 7): Collection
    {
        $start = today()->subDays(max($days - 1, 0))->toDateString();

        return $user->dailyCheckIns()
            ->whereDate('check_in_date', '>=', $start)
            ->whereDate('check_in_date', '<=', today()->toDateString())
            ->orderBy('check_in_date')
            ->get();
    }

    /**
     * Build a deterministic seven-day series for the mood/energy chart.
     *
     * @return array{
     *     labels: list<string>,
     *     energy: list<int|null>,
     *     focus: list<int|null>,
     *     average: float|null,
     *     has_data: bool
     * }
     */
    public function chartFor(User $user, int $days = 7): array
    {
        $days = max($days, 1);
        $start = today()->subDays($days - 1);
        $checkIns = $this->recent($user, $days)
            ->keyBy(fn (DailyCheckIn $checkIn): string => $checkIn->check_in_date->toDateString());

        $labels = [];
        $energy = [];
        $focus = [];
        $values = [];

        for ($index = 0; $index < $days; $index++) {
            /** @var Carbon $date */
            $date = $start->copy()->addDays($index);
            $checkIn = $checkIns->get($date->toDateString());

            $labels[] = Carbon::parse($date)->settings(['locale' => 'id'])->translatedFormat('D');
            $energy[] = $checkIn?->energy_level;
            $focus[] = $checkIn?->focus_level;

            foreach ([$checkIn?->energy_level, $checkIn?->focus_level] as $value) {
                if ($value !== null) {
                    $values[] = $value;
                }
            }
        }

        $average = $values === []
            ? null
            : round(array_sum($values) / count($values), 1);

        return [
            'labels' => $labels,
            'energy' => $energy,
            'focus' => $focus,
            'average' => $average,
            'has_data' => $values !== [],
        ];
    }
}
