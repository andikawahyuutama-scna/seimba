<?php

namespace App\Services;

use App\Models\User;

class GardenActivityService
{
    public function recordPointsAward(User $user, int $points): void
    {
        $garden = $user->userGarden()
            ->lockForUpdate()
            ->first();

        if ($garden === null) {
            $garden = $user->userGarden()->create([
                'name' => 'My Garden',
                'level' => 1,
                'experience' => 0,
                'garden_state' => [
                    'planted_items' => [],
                    'purchases' => [],
                    'care_count' => 0,
                    'last_cared_at' => null,
                    'last_activity_at' => null,
                ],
            ]);
        }

        $experience = (int) $garden->experience + $points;
        $state = (array) ($garden->garden_state ?? []);
        $state['last_activity_at'] = now()->toIso8601String();

        $garden->fill([
            'experience' => $experience,
            'level' => GardenService::stageForExperience($experience),
            'garden_state' => $state,
        ])->save();
    }
}
