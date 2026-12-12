<?php

namespace App\Http\Requests;

use App\Models\AiConversation;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SendAiMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        $conversation = $this->route('conversation');

        return $conversation instanceof AiConversation
            && $this->user()?->can('update', $conversation) === true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $maxLength = max(1, (int) config('services.ai.max_message_length', 1200));

        return [
            'message' => ['required', 'string', 'max:'.$maxLength],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->message)) {
            $this->merge(['message' => trim($this->message)]);
        }
    }
}
