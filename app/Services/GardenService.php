<?php

namespace App\Services;

use App\Models\GardenItem;
use App\Models\PointsTransaction;
use App\Models\User;
use App\Models\UserGarden;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GardenService
{
    public const CARE_COST = 30;

    public const CARE_EXPERIENCE = 30;

    public function __construct(private readonly PointsService $points) {}

    public function gardenFor(User $user): UserGarden
    {
        $garden = $user->userGarden()->first();

        if ($garden !== null) {
            return $garden;
        }

        return $user->userGarden()->create([
            'name' => 'My Garden',
            'level' => 1,
            'experience' => 0,
            'garden_state' => $this->emptyState(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function pageData(User $user): array
    {
        $garden = $this->gardenFor($user);
        $state = $this->normaliseState($garden);
        $progress = $this->progressFor($garden->experience);
        $owned = $state['planted_items'];

        $catalog = GardenItem::query()
            ->where('is_active', true)
            ->orderBy('cost_points')
            ->orderBy('id')
            ->get();

        $pointsSummary = $this->points->summaryFor($user);

        return [
            'garden' => [
                'name' => $garden->name,
                'level' => $garden->level,
                'experience' => (int) $garden->experience,
                'stage' => $progress['stage'],
                'target' => $progress['target'],
                'progress' => $progress['progress'],
                'plantedItems' => $owned,
            ],
            'points' => $pointsSummary['balance'],
            'pointsSummary' => $pointsSummary,
            'catalog' => $catalog
                ->map(fn (GardenItem $item): array => [
                    'id' => $item->id,
                    'name' => $item->name,
                    'description' => $item->description ?? '',
                    'itemType' => $item->item_type,
                    'costPoints' => (int) $item->cost_points,
                    'assetKey' => $this->assetKeyFor($item),
                    'rarity' => $item->rarity,
                    'owned' => in_array($this->assetKeyFor($item), $owned, true),
                ])
                ->values()
                ->all(),
            'careCost' => self::CARE_COST,
            'pointsHistory' => $this->points
                ->transactionsFor($user, 12)
                ->map(fn (PointsTransaction $transaction): array => [
                    'id' => $transaction->id,
                    'type' => $transaction->transaction_type,
                    'amount' => (int) $transaction->amount,
                    'description' => $transaction->description ?? '',
                    'createdAtLabel' => Carbon::parse($transaction->created_at)
                        ->timezone(config('app.timezone'))
                        ->settings(['locale' => 'id'])
                        ->translatedFormat('d M Y, H.i'),
                ])
                ->values()
                ->all(),
            'userName' => $user->name,
        ];
    }

    public function care(User $user): UserGarden
    {
        return DB::transaction(function () use ($user): UserGarden {
            $garden = $this->lockGarden($user);
            $state = $this->normaliseState($garden);

            $this->points->spend(
                $user,
                self::CARE_COST,
                'garden_care',
                null,
                'Merawat taman',
                ['experience' => self::CARE_EXPERIENCE],
            );

            $experience = (int) $garden->experience + self::CARE_EXPERIENCE;
            $state['care_count'] = (int) ($state['care_count'] ?? 0) + 1;
            $state['last_cared_at'] = now()->toIso8601String();

            $garden->fill([
                'experience' => $experience,
                'level' => $this->stageFor($experience),
                'garden_state' => $state,
            ])->save();

            return $garden->refresh();
        });
    }

    public function purchase(User $user, GardenItem $item): UserGarden
    {
        if (! $item->is_active) {
            throw ValidationException::withMessages([
                'item' => 'Item taman ini sedang tidak tersedia.',
            ]);
        }

        $assetKey = $this->assetKeyFor($item);

        return DB::transaction(function () use ($user, $item, $assetKey): UserGarden {
            $garden = $this->lockGarden($user);
            $state = $this->normaliseState($garden);

            if (in_array($assetKey, $state['planted_items'], true)) {
                throw ValidationException::withMessages([
                    'item' => 'Item ini sudah ada di tamanmu.',
                ]);
            }

            if ((int) $item->cost_points > 0) {
                $this->points->spend(
                    $user,
                    (int) $item->cost_points,
                    'garden_item',
                    $item->id,
                    "Membeli {$item->name}",
                    [
                        'item_id' => $item->id,
                        'asset_key' => $assetKey,
                    ],
                );
            }

            $state['planted_items'][] = $assetKey;
            $state['purchases'][] = [
                'item_id' => $item->id,
                'asset_key' => $assetKey,
                'purchased_at' => now()->toIso8601String(),
            ];

            $garden->fill(['garden_state' => $state])->save();

            return $garden->refresh();
        });
    }

    /**
     * @return array{stage: int, target: int, progress: int}
     */
    public function progressFor(int $experience): array
    {
        $stage = $this->stageFor($experience);
        $target = match ($stage) {
            1 => 150,
            2 => 300,
            default => 600,
        };

        return [
            'stage' => $stage,
            'target' => $target,
            'progress' => min(100, (int) round(($experience / $target) * 100)),
        ];
    }

    private function lockGarden(User $user): UserGarden
    {
        $garden = UserGarden::query()
            ->where('user_id', $user->id)
            ->lockForUpdate()
            ->first();

        if ($garden !== null) {
            return $garden;
        }

        return $user->userGarden()->create([
            'name' => 'My Garden',
            'level' => 1,
            'experience' => 0,
            'garden_state' => $this->emptyState(),
        ]);
    }

    private function stageFor(int $experience): int
    {
        return match (true) {
            $experience >= 600 => 4,
            $experience >= 300 => 3,
            $experience >= 150 => 2,
            default => 1,
        };
    }

    private function assetKeyFor(GardenItem $item): string
    {
        return $item->asset_key !== null && $item->asset_key !== ''
            ? (string) $item->asset_key
            : "item-{$item->id}";
    }

    /**
     * @return array{
     *     planted_items: list<string>,
     *     purchases: list<array<string, mixed>>,
     *     care_count: int,
     *     last_cared_at: string|null
     * }
     */
    private function normaliseState(UserGarden $garden): array
    {
        $state = (array) ($garden->garden_state ?? []);
        $planted = array_values(array_filter(
            (array) ($state['planted_items'] ?? []),
            fn (mixed $value): bool => is_string($value) && $value !== '',
        ));

        return [
            'planted_items' => $planted,
            'purchases' => array_values((array) ($state['purchases'] ?? [])),
            'care_count' => (int) ($state['care_count'] ?? 0),
            'last_cared_at' => $state['last_cared_at'] ?? null,
        ];
    }

    /**
     * @return array{planted_items: list<string>, purchases: list<array<string, mixed>>, care_count: int, last_cared_at: string|null}
     */
    private function emptyState(): array
    {
        return [
            'planted_items' => [],
            'purchases' => [],
            'care_count' => 0,
            'last_cared_at' => null,
        ];
    }
}
