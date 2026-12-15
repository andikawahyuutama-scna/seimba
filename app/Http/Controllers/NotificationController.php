<?php

namespace App\Http\Controllers;

use App\Enums\NotificationCategory;
use App\Services\NotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function __construct(private readonly NotificationService $notifications) {}

    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'category' => ['nullable', 'string', Rule::enum(NotificationCategory::class)],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $category = isset($validated['category'])
            ? NotificationCategory::from($validated['category'])
            : null;

        $listing = $this->notifications->listFor(
            $request->user(),
            $category,
            (int) ($validated['page'] ?? 1),
        );

        return Inertia::render('notifications', [
            'notifications' => $listing['items'],
            'unreadCount' => $listing['unreadCount'],
            'categoryCounts' => (object) $listing['categoryCounts'],
            'total' => $listing['total'],
            'currentPage' => $listing['currentPage'],
            'lastPage' => $listing['lastPage'],
            'activeCategory' => $category?->value,
            'categories' => collect(NotificationCategory::cases())
                ->map(fn (NotificationCategory $case): array => [
                    'value' => $case->value,
                    'label' => $case->label(),
                ])
                ->values()
                ->all(),
        ]);
    }

    public function markRead(DatabaseNotification $notification): RedirectResponse
    {
        $this->authorize('update', $notification);

        $this->notifications->markAsRead($notification);

        return back();
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $this->notifications->markAllAsRead($request->user());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Semua notifikasi ditandai sudah dibaca.',
        ]);

        return back();
    }

    public function destroy(DatabaseNotification $notification): RedirectResponse
    {
        $this->authorize('delete', $notification);

        $this->notifications->destroy($notification);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Notifikasi dihapus.',
        ]);

        return back();
    }
}
