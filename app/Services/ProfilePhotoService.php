<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ProfilePhotoService
{
    private const DIRECTORY = 'profile-photos';

    public function diskName(): string
    {
        return (string) config('filesystems.profile_photo_disk', 'profile_photos');
    }

    public function store(User $user, UploadedFile $photo): string
    {
        $disk = $this->diskName();

        // Files are streamed through the Laravel route, so the bucket can stay
        // private. Do not pass a public visibility option: Supabase Storage's
        // S3 compatibility layer does not support ACLs.
        $newPath = Storage::disk($disk)->putFile(
            self::DIRECTORY.'/'.$user->getKey(),
            $photo,
        );

        if (! is_string($newPath) || $newPath === '') {
            throw new RuntimeException('Foto profil gagal disimpan ke storage.');
        }

        if (! $this->isSafePath($newPath, $user->getKey())) {
            throw new RuntimeException('Path foto profil dari storage tidak valid.');
        }

        try {
            /** @var string|null $oldPath */
            $oldPath = DB::transaction(function () use ($user, $newPath): ?string {
                $locked = User::query()
                    ->whereKey($user->getKey())
                    ->lockForUpdate()
                    ->firstOrFail();
                $previousPath = $locked->avatar_path;

                $locked->forceFill(['avatar_path' => $newPath])->save();

                return is_string($previousPath) ? $previousPath : null;
            });
        } catch (Throwable $exception) {
            // The database still points at the old photo, so remove only the
            // new file that was never committed to the user row.
            $this->deleteFile($newPath, $user->getKey());
            throw $exception;
        }

        // Delete the exact path that was replaced while holding the row lock.
        // This prevents concurrent uploads from deleting or orphaning each
        // other's current photo.
        if ($oldPath !== null && $oldPath !== '' && $oldPath !== $newPath) {
            $this->deleteFile($oldPath, $user->getKey());
        }

        $user->refresh();

        return $newPath;
    }

    public function delete(User $user): bool
    {
        /** @var string|null $oldPath */
        $oldPath = DB::transaction(function () use ($user): ?string {
            $locked = User::query()
                ->whereKey($user->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $previousPath = $locked->avatar_path;

            if (! is_string($previousPath) || $previousPath === '') {
                return null;
            }

            $locked->forceFill(['avatar_path' => null])->save();

            return $previousPath;
        });

        if ($oldPath === null) {
            $user->refresh();

            return false;
        }

        $this->deleteFile($oldPath, $user->getKey());
        $user->refresh();

        return true;
    }

    public function urlFor(User $user): ?string
    {
        if (! is_string($user->avatar_path) || $user->avatar_path === '') {
            return null;
        }

        return route('profile.photo', [
            'user' => $user->getKey(),
            'v' => substr(hash('sha256', $user->avatar_path), 0, 10),
        ]);
    }

    public function response(User $user): ?StreamedResponse
    {
        $path = $user->avatar_path;

        if (! $this->isSafePath($path, $user->getKey())) {
            return null;
        }

        try {
            $disk = Storage::disk($this->diskName());

            if (! $disk->exists($path)) {
                return null;
            }

            return $disk->response($path, null, [
                'Cache-Control' => 'public, max-age=86400',
                'X-Content-Type-Options' => 'nosniff',
            ]);
        } catch (Throwable $exception) {
            Log::warning('Profile photo could not be served.', [
                'exception' => $exception::class,
                'user_id' => $user->getKey(),
            ]);

            return null;
        }
    }

    private function deleteFile(string $path, int|string $ownerId): void
    {
        if (! $this->isSafePath($path, $ownerId)) {
            Log::warning('Unsafe profile photo path was not deleted.', [
                'user_id' => $ownerId,
            ]);

            return;
        }

        try {
            Storage::disk($this->diskName())->delete($path);
        } catch (Throwable $exception) {
            Log::warning('Old profile photo could not be deleted.', [
                'exception' => $exception::class,
                'user_id' => $ownerId,
            ]);
        }
    }

    private function isSafePath(mixed $path, int|string $ownerId): bool
    {
        if (! is_string($path)) {
            return false;
        }

        $prefix = self::DIRECTORY.'/'.$ownerId.'/';

        if (! str_starts_with($path, $prefix) || str_contains($path, "\0")) {
            return false;
        }

        $filename = substr($path, strlen($prefix));

        return $filename !== ''
            && ! str_contains($filename, '/')
            && ! str_contains($filename, '\\')
            && ! str_contains($filename, '..');
    }
}
