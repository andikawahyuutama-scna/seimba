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
        $task = $this->route('task');

        foreach (array_keys($rules) as $field) {
            if (is_array($rules[$field])) {
                $rules[$field][] = 'sometimes';
            }
        }

        // A partial update that changes due_at must still respect the
        // scheduled_start_at already stored on the task.
        if (
            $task instanceof Task
            && $task->scheduled_start_at !== null
            && ! $this->filled('scheduled_start_at')
            && ! ($this->exists('scheduled_start_at') && $this->input('scheduled_start_at') === null)
        ) {
            $dueRules = $rules['due_at'] ?? [];

            if (is_array($dueRules)) {
                $dueRules[] = 'after_or_equal:'.$task->scheduled_start_at->format('Y-m-d H:i:s');
                $rules['due_at'] = $dueRules;
            }
        }

        return $rules;
    }
}
