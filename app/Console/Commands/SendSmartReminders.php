<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\ReminderService;
use Illuminate\Console\Command;

class SendSmartReminders extends Command
{
    protected $signature = 'seimba:send-reminders {--user= : Only process one user id}';

    protected $description = 'Send due SEIMBA smart reminders as database notifications';

    public function handle(ReminderService $reminders): int
    {
        $userId = $this->option('user');
        $sent = 0;

        User::query()
            ->select('id')
            ->when(
                is_numeric($userId),
                fn ($query) => $query->whereKey((int) $userId),
            )
            ->chunkById(100, function ($users) use ($reminders, &$sent): void {
                foreach ($users as $user) {
                    $sent += count($reminders->sendDueFor($user));
                }
            });

        $this->info("Sent {$sent} reminder(s).");

        return self::SUCCESS;
    }
}
