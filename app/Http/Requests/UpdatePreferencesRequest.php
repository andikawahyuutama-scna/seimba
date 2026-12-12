<?php

namespace App\Http\Requests;

use App\Services\PreferenceService;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePreferencesRequest extends FormRequest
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
            'theme' => ['sometimes', 'required', 'string', Rule::in(PreferenceService::THEMES)],
            'timezone' => ['sometimes', 'required', 'string', 'timezone'],
            'notifications' => ['sometimes', 'boolean'],
            'reminder_enabled' => ['sometimes', 'boolean'],
            'daily_goal_minutes' => ['sometimes', 'integer', 'min:5', 'max:1440'],
            'preferred_work_duration' => ['sometimes', 'integer', 'min:5', 'max:180'],
            'preferred_break_duration' => ['sometimes', 'integer', 'min:1', 'max:60'],
            'daily_screen_time_limit_minutes' => ['sometimes', 'integer', 'min:30', 'max:1440'],
            'daily_check_in_time' => ['sometimes', 'required', 'date_format:H:i'],
            'reminder_categories' => ['sometimes', 'array:'.implode(',', PreferenceService::REMINDER_CATEGORIES)],
            'reminder_categories.*' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'timezone.timezone' => 'Zona waktu tidak dikenal.',
            'daily_check_in_time.date_format' => 'Jam check-in harus menggunakan format HH:MM.',
            'reminder_categories.array' => 'Kategori pengingat tidak dikenal.',
        ];
    }
}
