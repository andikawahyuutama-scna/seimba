<?php

namespace App\Notifications\Channels;

use App\Models\User;
use App\Notifications\SeimbaNotification;
use App\Services\WebPushService;
use Illuminate\Notifications\Notification;

class WebPushChannel
{
    public function __construct(private readonly WebPushService $webPush) {}

    public function send(object $notifiable, Notification $notification): void
    {
        if (! $notifiable instanceof User || ! $notification instanceof SeimbaNotification) {
            return;
        }

        $this->webPush->send($notifiable, $notification);
    }
}
