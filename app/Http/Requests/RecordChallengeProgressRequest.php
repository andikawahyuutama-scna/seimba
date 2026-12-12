<?php

namespace App\Http\Requests;

use App\Models\UserChallenge;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class RecordChallengeProgressRequest extends FormRequest
{
    public function authorize(): bool
    {
        $participation = $this->route('userChallenge');

        return $participation instanceof UserChallenge
            && $this->user()?->can('update', $participation) === true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'progress_value' => ['nullable', 'integer', 'min:0', 'max:100000'],
        ];
    }
}
