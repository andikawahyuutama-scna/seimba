<?php

namespace App\Http\Resources;

use App\Enums\ScreenTimeCategory;
use App\Models\ScreenTimeAppUsage;
use App\Models\ScreenTimeEntry;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/**
 * @mixin ScreenTimeEntry
 */
class ScreenTimeEntryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var ScreenTimeEntry $entry */
        $entry = $this->resource;

        return [
            'id' => $entry->id,
            'recordedDate' => $entry->recorded_date->toDateString(),
            'dateLabel' => Carbon::parse($entry->recorded_date)
                ->settings(['locale' => 'id'])
                ->translatedFormat('d M Y'),
            'totalDurationMinutes' => $entry->total_duration_minutes,
            'totalLabel' => $this->formatDuration($entry->total_duration_minutes),
            'sourceType' => $entry->source_type,
            'notes' => $entry->notes ?? '',
            'appUsages' => $entry->appUsages
                ->map(fn (ScreenTimeAppUsage $usage): array => [
                    'id' => $usage->id,
                    'appName' => $usage->app_name,
                    'category' => $usage->category,
                    'categoryLabel' => ScreenTimeCategory::tryFrom($usage->category ?? '')?->label()
                        ?? 'Lainnya',
                    'durationMinutes' => $usage->duration_minutes,
                    'durationLabel' => $this->formatDuration($usage->duration_minutes),
                ])
                ->values()
                ->all(),
        ];
    }

    private function formatDuration(int $minutes): string
    {
        if ($minutes <= 0) {
            return '0 menit';
        }

        $hours = intdiv($minutes, 60);
        $remaining = $minutes % 60;

        if ($hours === 0) {
            return "{$remaining} menit";
        }

        return $remaining > 0
            ? "{$hours}j {$remaining}m"
            : "{$hours}j";
    }
}
