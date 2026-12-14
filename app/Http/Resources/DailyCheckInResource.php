<?php

namespace App\Http\Resources;

use App\Models\DailyCheckIn;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/**
 * @mixin DailyCheckIn
 */
class DailyCheckInResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var DailyCheckIn $checkIn */
        $checkIn = $this->resource;
        $savedAt = $checkIn->updated_at ?? $checkIn->created_at ?? now();
        $hour = (int) $savedAt->copy()->timezone(config('app.timezone'))->format('G');
        $period = $hour < 12 ? 'Pagi' : ($hour < 18 ? 'Siang' : 'Malam');

        return [
            'id' => $checkIn->id,
            'mood' => $checkIn->mood_label?->value,
            'energy' => $checkIn->energy_level,
            'focus' => $checkIn->focus_level,
            'note' => $checkIn->notes ?? '',
            'dateLabel' => Carbon::parse($checkIn->check_in_date)
                ->settings(['locale' => 'id'])
                ->translatedFormat('d M Y'),
            'timeLabel' => $savedAt
                ->copy()
                ->timezone(config('app.timezone'))
                ->format('H.i')." WIB • Refleksi {$period}",
            'timestamp' => $savedAt->getTimestamp() * 1000,
            'checkInDate' => $checkIn->check_in_date->toDateString(),
        ];
    }
}
