<?php

namespace App\Services;

use App\Enums\NotificationCategory;
use App\Models\User;
use App\Notifications\SeimbaNotification;
use Carbon\Carbon;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Database\Query\Expression;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;

class NotificationService
{
    public function __construct(private readonly PreferenceService $preferences) {}

    private const DROPDOWN_LIMIT = 5;

    private const PAGE_LIMIT = 50;

    /**
     * Lightweight payload shared with every authenticated page for the header
     * dropdown.
     *
     * @return array{unreadCount: int, items: list<array<string, mixed>>}
     */
    public function summaryFor(User $user): array
    {
        $this->syncTaskRemindersFor($user);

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
     *     total: int,
     *     currentPage: int,
     *     lastPage: int
     * }
     */
    public function listFor(
        User $user,
        ?NotificationCategory $category = null,
        int $page = 1,
    ): array {
        $this->syncTaskRemindersFor($user);

        $notifications = $user->notifications();
        $categoryValues = array_map(
            fn (NotificationCategory $case): string => $case->value,
            NotificationCategory::cases(),
        );
        $categoryCounts = [];

        foreach (NotificationCategory::cases() as $case) {
            $query = clone $notifications;

            $this->filterByCategory($query, $case, $categoryValues);

            $categoryCounts[$case->value] = $query->count();
        }

        $listing = clone $notifications;

        if ($category !== null) {
            $this->filterByCategory($listing, $category, $categoryValues);
        }

        $total = $listing->count();
        $lastPage = max(1, (int) ceil($total / self::PAGE_LIMIT));
        $page = min(max(1, $page), $lastPage);
        $items = $this->payloads(
            $listing->latest()
                ->forPage($page, self::PAGE_LIMIT)
                ->get(),
        );

        return [
            'items' => $items,
            'unreadCount' => $this->unreadCount($user),
            'categoryCounts' => $categoryCounts,
            'total' => $total,
            'currentPage' => $page,
            'lastPage' => $lastPage,
        ];
    }

    /**
     * Filter a notification query by category without database-specific JSON
     * SQL outside the selector itself.
     *
     * `notifications.data` is a TEXT column (Laravel's default schema), so
     * PostgreSQL needs an explicit jsonb cast before `->>`. SQLite reads the
     * same text through its portable `data->category` selector.
     *
     * @param  MorphMany<DatabaseNotification, User>  $query
     * @param  list<string>  $categoryValues
     */
    private function filterByCategory(
        MorphMany $query,
        NotificationCategory $category,
        array $categoryValues,
    ): void {
        $selector = $this->categorySelector($query);

        if ($category === NotificationCategory::System) {
            $query->where(function ($query) use ($selector, $categoryValues): void {
                $query->whereNull($selector)
                    ->orWhereNotIn($selector, $categoryValues);
            });

            return;
        }

        $query->where($selector, $category->value);
    }

    /**
     * @param  MorphMany<DatabaseNotification, User>  $query
     */
    private function categorySelector(MorphMany $query): string|Expression
    {
        $connection = $query->getModel()->getConnection();

        if ($connection->getDriverName() === 'pgsql') {
            return $connection->raw("data::jsonb->>'category'");
        }

        return 'data->category';
    }

    public function syncTaskRemindersFor(User $user): void
    {
        if (! Schema::hasTable('tasks')) {
            return;
        }

        $query = $user->tasks();

        if (Schema::hasColumn('tasks', 'done')) {
            $query->where('done', false);
        } elseif (Schema::hasColumn('tasks', 'is_completed')) {
            $query->where('is_completed', false);
        } elseif (Schema::hasColumn('tasks', 'completed_at')) {
            $query->whereNull('completed_at');
        }

        $timeColumn = $this->resolveTaskTimeColumn();
        $pendingTasks = $query->latest()->limit(5)->get();

        foreach ($pendingTasks as $task) {
            $title = (string) ($task->title ?? 'Tugas');
            $rawTime = $timeColumn !== null ? ($task->{$timeColumn} ?? null) : null;
            $scheduledAt = $this->parseTime($rawTime);
            $isOverdue = $scheduledAt !== null && Carbon::now()->gt($scheduledAt);

            if ($isOverdue) {
                $jamLewat = $scheduledAt->format('H:i');
                $this->sendOnce(
                    user: $user,
                    dedupeKey: 'task-overdue-'.$task->getKey().'-'.$scheduledAt->format('YmdHi'),
                    category: NotificationCategory::Tasks,
                    title: 'Jadwal lewat: '.$title,
                    message: "Jadwal jam {$jamLewat} untuk \"{$title}\" sudah lewat. Silakan perpanjang atau atur ulang waktunya.",
                    actionUrl: '/task-planner',
                );
            } else {
                $this->sendOnce(
                    user: $user,
                    dedupeKey: 'task-pending-'.$task->getKey(),
                    category: NotificationCategory::Tasks,
                    title: 'Pengingat tugas: '.$title,
                    message: 'Tugas "'.$title.'" masih menunggu untuk diselesaikan.',
                    actionUrl: '/task-planner',
                );
            }
        }
    }

    private function resolveTaskTimeColumn(): ?string
    {
        foreach (['due_at', 'deadline', 'scheduled_at', 'reminder_at'] as $column) {
            if (Schema::hasColumn('tasks', $column)) {
                return $column;
            }
        }

        return null;
    }

    private function parseTime(mixed $value): ?Carbon
    {
        if ($value === null || $value === '') {
            return null;
        }

        if ($value instanceof \DateTimeInterface) {
            return Carbon::instance($value);
        }

        if (is_string($value)) {
            try {
                return Carbon::parse($value);
            } catch (\Throwable) {
                return null;
            }
        }

        return null;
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
        ?CarbonInterface $now = null,
    ): bool {
        if ($this->preferences->isQuietHours($user, $now)) {
            return false;
        }

        if ($this->recentlySent($user, $dedupeKey, $windowHours)) {
            return false;
        }

        $user->notify(new SeimbaNotification(
            category: $category,
            title: $title,
            message: $message,
            actionUrl: $this->safeActionUrl($actionUrl ?? '/task-planner'),
            icon: $icon ?? $category->icon(),
            dedupeKey: $dedupeKey,
            evaluatedAt: $now,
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
        $title = (string) ($data['title'] ?? 'Notifikasi SEIMBA');
        $message = (string) ($data['message'] ?? '');
        $isOverdue = str_contains(strtolower($title), 'jadwal lewat')
            || str_contains(strtolower($title), 'waktu terlewat')
            || str_contains(strtolower($message), 'sudah lewat');

        $rawActionUrl = $this->safeActionUrl(
            is_string($data['actionUrl'] ?? null) ? $data['actionUrl'] : null,
        );
        $actionUrl = ($isOverdue || $category === NotificationCategory::Tasks || $rawActionUrl === null || $rawActionUrl === '/dashboard')
            ? '/task-planner'
            : $rawActionUrl;

        $createdAt = $notification->created_at;
        $createdAtValue = $createdAt !== null
            ? CarbonImmutable::parse($createdAt)
            : null;

        return [
            'id' => $notification->id,
            'category' => $category->value,
            'categoryLabel' => (string) ($data['categoryLabel'] ?? $category->label()),
            'title' => $title,
            'message' => $message,
            'isOverdue' => $isOverdue,
            'badgeColor' => $isOverdue ? 'red' : 'default',
            'actionUrl' => $actionUrl,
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

    public function recentlySent(User $user, string $dedupeKey, int $windowHours): bool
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

        if (
            ! str_starts_with($url, '/')
            || str_starts_with($url, '//')
            || str_contains($url, '\\')
            || preg_match('/[\x00-\x1F\x7F]/', $url) === 1
        ) {
            return null;
        }

        return $url;
    }
}
