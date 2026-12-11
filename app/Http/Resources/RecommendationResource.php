<?php

namespace App\Http\Resources;

use App\Models\Recommendation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Recommendation
 */
class RecommendationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var Recommendation $recommendation */
        $recommendation = $this->resource;

        return [
            'id' => $recommendation->id,
            'type' => $recommendation->recommendation_type?->value,
            'typeLabel' => $recommendation->recommendation_type?->label(),
            'title' => $recommendation->title,
            'message' => $recommendation->message,
            'rationale' => $recommendation->rationale,
            'priority' => $recommendation->priority?->value,
            'priorityLabel' => $recommendation->priority?->label(),
            'status' => $recommendation->status?->value,
            'context' => $recommendation->context,
            'generatedAt' => $recommendation->generated_at?->toIso8601String(),
            'expiresAt' => $recommendation->expires_at?->toIso8601String(),
        ];
    }
}
