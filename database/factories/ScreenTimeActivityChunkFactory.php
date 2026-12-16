<?php

namespace Database\Factories;

use App\Models\ScreenTimeActivityChunk;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<ScreenTimeActivityChunk>
 */
class ScreenTimeActivityChunkFactory extends Factory
{
    protected $model = ScreenTimeActivityChunk::class;

    public function definition(): array
    {
        $startedAt = now()->subSeconds(15);
        $endedAt = now();

        return [
            'user_id' => User::factory(),
            'chunk_uuid' => (string) Str::uuid(),
            'started_at' => $startedAt,
            'ended_at' => $endedAt,
            'duration_seconds' => 15,
            'timezone' => 'Asia/Jakarta',
            'recorded_date' => $startedAt->toDateString(),
            'reason' => 'checkpoint',
        ];
    }
}
