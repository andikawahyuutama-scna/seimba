<?php

namespace App\Notifications;

use App\Enums\NotificationCategory;
use Illuminate\Notifications\Notification;

class SeimbaNotification extends Notification
{
    public function __construct(
        public readonly NotificationCategory $category,
        public readonly string $title,
        public readonly string $message,
        public readonly ?string $actionUrl = null,
        public readonly string $icon = 'bell',
        public readonly ?string $dedupeKey = null,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'webpush'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'category' => $this->category->value,
            'categoryLabel' => $this->category->label(),
            'title' => $this->title,
            'message' => $this->message,
            'actionUrl' => $this->actionUrl,
            'icon' => $this->icon,
            'dedupeKey' => $this->dedupeKey,
        ];
    }
}
