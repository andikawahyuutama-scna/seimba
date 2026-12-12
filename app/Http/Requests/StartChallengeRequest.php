<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StartChallengeRequest extends FormRequest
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
            'target_sessions' => ['nullable', 'integer', 'min:1', 'max:30'],
            'duration_minutes' => ['nullable', 'integer', 'min:1', 'max:600'],
        ];
    }
}
