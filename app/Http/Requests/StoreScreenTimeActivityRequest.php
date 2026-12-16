<?php

namespace App\Http\Requests;

use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreScreenTimeActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $maxChunkSeconds = max(1, (int) config('screen_time.max_chunk_seconds', 300));

        return [
            'chunk_uuid' => ['required', 'uuid'],
            'started_at' => ['required', 'date'],
            'ended_at' => ['required', 'date', 'after_or_equal:started_at'],
            'duration_seconds' => [
                'required',
                'integer:strict',
                'min:1',
                'max:'.$maxChunkSeconds,
            ],
            'timezone' => [
                'required',
                'string',
                'max:64',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_string($value) || ! in_array($value, timezone_identifiers_list(), true)) {
                        $fail('Zona waktu tidak valid.');
                    }
                },
            ],
            'reason' => [
                'required',
                'string',
                'in:checkpoint,hidden,pagehide,unmount,logout,midnight',
            ],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            try {
                $startedAt = CarbonImmutable::parse((string) $this->input('started_at'));
                $endedAt = CarbonImmutable::parse((string) $this->input('ended_at'));
            } catch (\Throwable) {
                $validator->errors()->add('started_at', 'Waktu aktivitas tidak valid.');

                return;
            }

            $now = CarbonImmutable::now();
            $maxFutureSeconds = max(0, (int) config('screen_time.max_clock_skew_seconds', 300));
            $maxAgeDays = max(1, (int) config('screen_time.max_queue_age_days', 30));
            $toleranceSeconds = max(0, (int) config('screen_time.clock_tolerance_seconds', 60));

            if ($endedAt->greaterThan($now->addSeconds($maxFutureSeconds))) {
                $validator->errors()->add('ended_at', 'Waktu ending chunk berada terlalu jauh di masa depan.');
            }

            if ($startedAt->lessThan($now->subDays($maxAgeDays))) {
                $validator->errors()->add('started_at', 'Chunk aktivitas terlalu lama untuk dikirim.');
            }

            $wallSeconds = $endedAt->getTimestamp() - $startedAt->getTimestamp();
            $durationSeconds = (int) $this->input('duration_seconds', 0);

            if ($wallSeconds < 0) {
                $validator->errors()->add('ended_at', 'Waktu ending harus setelah waktu mulai.');
            } elseif ($durationSeconds > $wallSeconds + $toleranceSeconds) {
                $validator->errors()->add(
                    'duration_seconds',
                    'Durasi aktivitas melebihi rentang waktu chunk.',
                );
            }
        });
    }
}
