<?php

namespace App\Http\Requests;

use App\Enums\MoodType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDailyCheckInRequest extends FormRequest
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
            'mood_label' => ['required', Rule::enum(MoodType::class)],
            'energy_level' => ['required', 'integer', 'between:1,5'],
            'focus_level' => ['required', 'integer', 'between:1,5'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
