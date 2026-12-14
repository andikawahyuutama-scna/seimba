<?php

namespace App\Http\Requests;

use App\Enums\ScreenTimeCategory;
use App\Models\ScreenTimeEntry;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateScreenTimeRequest extends FormRequest
{
    public function authorize(): bool
    {
        $entry = $this->route('screenTime');

        return $entry instanceof ScreenTimeEntry
            && $this->user()?->can('update', $entry) === true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'recorded_date' => [
                'sometimes',
                'date_format:Y-m-d',
                'before_or_equal:'.today()->toDateString(),
            ],
            'total_duration_minutes' => ['sometimes', 'integer', 'min:0', 'max:1440'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'app_usages' => ['sometimes', 'nullable', 'array', 'max:50'],
            'app_usages.*.app_name' => ['required', 'string', 'max:80'],
            'app_usages.*.category' => ['nullable', Rule::enum(ScreenTimeCategory::class)],
            'app_usages.*.duration_minutes' => ['required', 'integer', 'min:0', 'max:1440'],
        ];
    }

    /**
     * Keep one entry per user per day and validate the app usage total.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $entry = $this->route('screenTime');

            if (! $entry instanceof ScreenTimeEntry) {
                return;
            }

            $date = $this->input('recorded_date', $entry->recorded_date->toDateString());

            $conflict = ScreenTimeEntry::query()
                ->where('user_id', $entry->user_id)
                ->whereDate('recorded_date', $date)
                ->whereKeyNot($entry->getKey())
                ->exists();

            if ($conflict) {
                $validator->errors()->add(
                    'recorded_date',
                    'Sudah ada catatan screen time pada tanggal tersebut.',
                );

                return;
            }

            if (! $this->exists('app_usages')) {
                return;
            }

            $total = (int) $this->input(
                'total_duration_minutes',
                $entry->total_duration_minutes,
            );
            $appTotal = collect((array) $this->input('app_usages', []))
                ->sum(fn (mixed $usage): int => (int) data_get($usage, 'duration_minutes', 0));

            if ($appTotal > $total) {
                $validator->errors()->add(
                    'app_usages',
                    'Total durasi aplikasi tidak boleh melebihi total durasi screen time.',
                );
            }
        });
    }
}
