<?php

namespace App\Services;

use App\Enums\NotificationCategory;
use App\Models\User;
use App\Notifications\SeimbaNotification;
use Carbon\CarbonImmutable;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Collection;

class NotificationService
{
    private const DROPDOWN_LIMIT = 5;

    private const PAGE_LIMIT = 50;

    private const SCAN_LIMIT = 200;

    /**
     * Lightweight payload shared with every authenticated page for the header
     * dropdown.
     *
     * @return array{unreadCount: int, items: list<array<string, mixed>>}
     */
    public function summaryFor(User $user): array
    {
        return [
            'unreadCount' => $this->unreadCount($user),
            'items' => $this->payloads(
                $user->notifications()
                    ->latest()
                    ->limit(self::DROPDOWN_LIMIT)
                    ->get(),
            ),
        ];
    }

    /**
     * Full listing for the notification center page.
     *
     * @return array{
     *     items: list<array<string, mixed>>,
     *     unreadCount: int,
     *     categoryCounts: array<string, int>,
     *     total: int
     * }
     */
    public function listFor(User $user, ?NotificationCategory $category = null): array
    {
        $scanned = $user->notifications()
            ->latest()
            ->limit(self::SCAN_LIMIT)
            ->get();

        $allPayloads = $this->payloads($scanned);
        $payloads = collect($allPayloads);

        if ($category !== null) {
            $payloads = $payloads
                ->where('category', $category->value)
                ->values();
        }

        $categoryCounts = [];

        foreach ($allPayloads as $payload) {
            $key = (string) $payload['category'];
            $categoryCounts[$key] = ($categoryCounts[$key] ?? 0) + 1;
        }

        $items = [];

        foreach ($payloads->take(self::PAGE_LIMIT) as $payload) {
            $items[] = $payload;
        }

        return [
            'items' => $items,
            'unreadCount' => $this->unreadCount($user),
            'categoryCounts' => $categoryCounts,
            'total' => $payloads->count(),
        ];
    }

    public function unreadCount(User $user): int
    {
        return $user->unreadNotifications()->count();
    }

    public function markAsRead(DatabaseNotification $notification): void
    {
        $notification->markAsRead();
    }

    public function markAllAsRead(User $user): int
    {
        return $user->unreadNotifications()->update([
            'read_at' => now(),
        ]);
    }

    public function destroy(DatabaseNotification $notification): void
    {
        $notification->delete();
    }

    /**
     * Send a database notification at most once per dedupe window.
     */
    public function sendOnce(
        User $user,
        string $dedupeKey,
        NotificationCategory $category,
        string $title,
        string $message,
        ?string $actionUrl = null,
        ?string $icon = null,
        int $windowHours = 24,
    ): bool {
        if ($this->recentlySent($user, $dedupeKey, $windowHours)) {
            return false;
        }

        $user->notify(new SeimbaNotification(
            category: $category,
            title: $title,
            message: $message,
            actionUrl: $this->safeActionUrl($actionUrl),
            icon: $icon ?? $category->icon(),
            dedupeKey: $dedupeKey,
        ));

        return true;
    }

    /**
     * @param  Collection<int, DatabaseNotification>  $notifications
     * @return list<array<string, mixed>>
     */
    private function payloads(Collection $notifications): array
    {
        $payloads = [];

        foreach ($notifications as $notification) {
            $payloads[] = $this->payload($notification);
        }

        return $payloads;
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(DatabaseNotification $notification): array
    {
        $data = $notification->data;
        $category = NotificationCategory::tryFrom((string) ($data['category'] ?? ''))
            ?? NotificationCategory::System;
        $createdAt = $notification->created_at;
        $createdAtValue = $createdAt !== null
            ? CarbonImmutable::parse($createdAt)
            : null;

        return [
            'id' => $notification->id,
            'category' => $category->value,
            'categoryLabel' => (string) ($data['categoryLabel'] ?? $category->label()),
            'title' => (string) ($data['title'] ?? 'Notifikasi SEIMBA'),
            'message' => (string) ($data['message'] ?? ''),
            'actionUrl' => $this->safeActionUrl(
                is_string($data['actionUrl'] ?? null) ? $data['actionUrl'] : null,
            ),
            'icon' => (string) ($data['icon'] ?? $category->icon()),
            'isRead' => $notification->read_at !== null,
            'readAt' => $notification->read_at?->toIso8601String(),
            'createdAt' => $createdAtValue?->toIso8601String(),
            'createdAtLabel' => $createdAtValue !== null
                ? $this->localized($createdAtValue)->diffForHumans()
                : null,
        ];
    }

    private function localized(CarbonImmutable $date): CarbonImmutable
    {
        $localized = $date->locale('id');

        return is_string($localized) ? $date : $localized;
    }

    private function recentlySent(User $user, string $dedupeKey, int $windowHours): bool
    {
        return $user->notifications()
            ->where('created_at', '>=', now()->subHours(max(1, $windowHours)))
            ->get()
            ->contains(
                fn (DatabaseNotification $notification): bool => ($notification->data['dedupeKey'] ?? null) === $dedupeKey,
            );
    }

    private function safeActionUrl(?string $url): ?string
    {
        if ($url === null || $url === '') {
            return null;
        }

        return str_starts_with($url, '/') && ! str_starts_with($url, '//')
            ? $url
            : null;
    }
}
