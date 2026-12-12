<?php

namespace App\Http\Requests;

use App\Models\UserChallenge;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateUserChallengeRequest extends FormRequest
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
            'target_sessions' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'duration_minutes' => ['sometimes', 'integer', 'min:1', 'max:600'],
        ];
    }
}
