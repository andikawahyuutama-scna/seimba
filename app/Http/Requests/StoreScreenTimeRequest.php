<?php

namespace App\Http\Requests;

use App\Enums\ScreenTimeCategory;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreScreenTimeRequest extends FormRequest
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
        return [
            'recorded_date' => [
                'nullable',
                'date_format:Y-m-d',
                'before_or_equal:'.today()->toDateString(),
            ],
            'total_duration_minutes' => ['required', 'integer', 'min:0', 'max:1440'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'app_usages' => ['sometimes', 'nullable', 'array', 'max:50'],
            'app_usages.*.app_name' => ['required', 'string', 'max:80'],
            'app_usages.*.category' => ['nullable', Rule::enum(ScreenTimeCategory::class)],
            'app_usages.*.duration_minutes' => ['required', 'integer', 'min:0', 'max:1440'],
        ];
    }

    /**
     * Ensure the sum of app usage durations never exceeds the entry total.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $total = (int) $this->input('total_duration_minutes', 0);
            $appTotal = $this->appUsageTotal();

            if ($appTotal > $total) {
                $validator->errors()->add(
                    'app_usages',
                    'Total durasi aplikasi tidak boleh melebihi total durasi screen time.',
                );
            }
        });
    }

    protected function appUsageTotal(): int
    {
        return collect((array) $this->input('app_usages', []))
            ->sum(fn (mixed $usage): int => (int) data_get($usage, 'duration_minutes', 0));
    }
}
