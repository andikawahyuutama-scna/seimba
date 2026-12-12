<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\ReminderService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class SendSmartReminders extends Command
{
    protected $signature = 'seimba:send-reminders {--user= : Only process one user id}';

    protected $description = 'Send due SEIMBA smart reminders as database notifications';

    public function handle(ReminderService $reminders): int
    {
        $userId = $this->option('user');
        $sent = 0;
        $failed = 0;

        User::query()
            ->select('id')
            ->when(
                is_numeric($userId),
                fn ($query) => $query->whereKey((int) $userId),
            )
            ->chunkById(100, function ($users) use ($reminders, &$sent, &$failed): void {
                foreach ($users as $user) {
                    try {
                        $sent += count($reminders->sendDueFor($user));
                    } catch (Throwable $exception) {
                        $failed++;

                        // One corrupt row must not block reminders for every
                        // other user in the batch.
                        Log::warning('Smart reminder failed for a user.', [
                            'user_id' => $user->id,
                            'exception' => $exception::class,
                        ]);
                    }
                }
            });

        $this->info("Sent {$sent} reminder(s).");

        if ($failed > 0) {
            $this->warn("Skipped {$failed} user(s) after an error.");
        }

        return self::SUCCESS;
    }
}
