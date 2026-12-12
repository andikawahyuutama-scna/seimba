<?php

namespace App\Http\Requests;

use Carbon\CarbonImmutable;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;

class PersonalInsightRequest extends FormRequest
{
    public const DEFAULT_DAYS = 7;

    public const MAX_DAYS = 366;

    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'start_date.date_format' => 'Tanggal mulai harus menggunakan format YYYY-MM-DD.',
            'end_date.date_format' => 'Tanggal akhir harus menggunakan format YYYY-MM-DD.',
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $today = CarbonImmutable::parse(today()->toDateString())->startOfDay();
            $startValue = $this->input('start_date');
            $endValue = $this->input('end_date');

            $end = is_string($endValue) && $endValue !== ''
                ? CarbonImmutable::parse($endValue)->startOfDay()
                : $today;
            $start = is_string($startValue) && $startValue !== ''
                ? CarbonImmutable::parse($startValue)->startOfDay()
                : $end->subDays(self::DEFAULT_DAYS - 1);

            if ($end->greaterThan($today)) {
                $validator->errors()->add(
                    'end_date',
                    'Tanggal akhir tidak boleh melebihi hari ini.',
                );
            }

            if ($start->greaterThan($end)) {
                $validator->errors()->add(
                    'start_date',
                    'Tanggal mulai tidak boleh setelah tanggal akhir.',
                );

                return;
            }

            if ($start->diffInDays($end) > self::MAX_DAYS - 1) {
                $validator->errors()->add(
                    'start_date',
                    'Rentang tanggal maksimal '.self::MAX_DAYS.' hari.',
                );
            }
        });
    }

    public function startDate(): CarbonImmutable
    {
        $value = $this->validated('start_date');

        if (is_string($value) && $value !== '') {
            return CarbonImmutable::parse($value)->startOfDay();
        }

        return $this->endDate()->subDays(self::DEFAULT_DAYS - 1);
    }

    public function endDate(): CarbonImmutable
    {
        $value = $this->validated('end_date');

        if (is_string($value) && $value !== '') {
            return CarbonImmutable::parse($value)->startOfDay();
        }

        return CarbonImmutable::parse(today()->toDateString())->startOfDay();
    }
}
