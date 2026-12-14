<?php

namespace App\Http\Requests;

use App\Models\Task;

class UpdateTaskRequest extends StoreTaskRequest
{
    public function authorize(): bool
    {
        $task = $this->route('task');

        return $task instanceof Task
            && $this->user()?->can('update', $task) === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $rules = parent::rules();

        foreach (array_keys($rules) as $field) {
            if (is_array($rules[$field])) {
                $rules[$field][] = 'sometimes';
            }
        }

        return $rules;
    }
}
