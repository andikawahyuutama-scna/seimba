<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ProfilePhotoService;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

class ProfilePhotoTest extends TestCase
{
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGN0izJiYGBgYmBgYGBgAAAKFgDWrfw/PAAAAABJRU5ErkJggg==';

    private const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDjqKKK4DE//9k=';

    private const WEBP = 'UklGRi4AAABXRUJQVlA4ICIAAABQAQCdASoCAAIAAUAmJQBOgC6gAP7yIl9feUOxMfyfojAA';

    protected function setUp(): void
    {
        parent::setUp();

        config()->set('filesystems.profile_photo_disk', 'profile_photos');
        Storage::fake('profile_photos');
    }

    private function image(string $name = 'avatar.png', string $mime = 'image/png', string $encoded = self::PNG): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'seimba-photo-');

        if ($path === false) {
            $this->fail('Could not create a temporary image file.');
        }

        file_put_contents($path, base64_decode($encoded, true));

        return new UploadedFile($path, $name, $mime, null, true);
    }

    private function oversizedImage(): UploadedFile
    {
        $path = tempnam(sys_get_temp_dir(), 'seimba-large-photo-');

        if ($path === false) {
            $this->fail('Could not create a temporary image file.');
        }

        file_put_contents(
            $path,
            base64_decode(self::JPEG, true).str_repeat("\0", 2 * 1024 * 1024),
        );

        return new UploadedFile($path, 'huge.jpg', 'image/jpeg', null, true);
    }

    public function test_guests_and_unauthenticated_users_cannot_upload_a_photo(): void
    {
        $this->post(route('profile.photo.update'), [
            'photo' => $this->image(),
        ])->assertRedirect(route('login'));

        Storage::disk('profile_photos')->assertDirectoryEmpty('/');
    }

    public function test_user_can_upload_a_profile_photo_and_the_path_is_stored(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('profile.photo.update'), [
                'photo' => $this->image(),
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $user->refresh();

        $this->assertNotNull($user->avatar_path);
        $this->assertStringStartsWith('profile-photos/'.$user->id.'/', $user->avatar_path);
        Storage::disk('profile_photos')->assertExists($user->avatar_path);

        $this->actingAs($user)
            ->get(route('profile.demo'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('account.avatarUrl', fn (string $url): bool => str_contains($url, '/profile/photo/'.$user->id)));
    }

    public function test_supported_jpeg_and_webp_images_are_accepted(): void
    {
        $user = User::factory()->create();

        foreach ([['avatar.jpg', 'image/jpeg', self::JPEG], ['avatar.webp', 'image/webp', self::WEBP]] as [$name, $mime, $encoded]) {
            $this->actingAs($user)
                ->post(route('profile.photo.update'), [
                    'photo' => $this->image($name, $mime, $encoded),
                ])
                ->assertSessionHasNoErrors();
        }

        $this->assertCount(1, Storage::disk('profile_photos')->allFiles('profile-photos/'.$user->id));
        $this->assertNotNull($user->refresh()->avatar_path);
    }

    public function test_profile_photo_url_serves_the_stored_file(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post(route('profile.photo.update'), ['photo' => $this->image()])
            ->assertSessionHasNoErrors();

        $this->get(route('profile.photo', $user))
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png');
    }

    public function test_replacing_a_photo_removes_the_old_file_after_the_new_one_is_saved(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('profile.photo.update'), [
            'photo' => $this->image('first.png'),
        ])->assertSessionHasNoErrors();
        $firstPath = $user->refresh()->avatar_path;

        $this->actingAs($user)->post(route('profile.photo.update'), [
            'photo' => $this->image('second.jpg', 'image/jpeg', self::JPEG),
        ])->assertSessionHasNoErrors();
        $secondPath = $user->refresh()->avatar_path;

        $this->assertNotSame($firstPath, $secondPath);
        Storage::disk('profile_photos')->assertMissing($firstPath);
        Storage::disk('profile_photos')->assertExists($secondPath);
    }

    public function test_invalid_file_and_oversized_file_are_rejected_without_losing_the_old_photo(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('profile.photo.update'), [
            'photo' => $this->image(),
        ])->assertSessionHasNoErrors();
        $oldPath = $user->refresh()->avatar_path;

        $this->actingAs($user)
            ->post(route('profile.photo.update'), [
                'photo' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
            ])
            ->assertSessionHasErrors('photo');

        $this->actingAs($user)
            ->post(route('profile.photo.update'), [
                'photo' => $this->oversizedImage(),
            ])
            ->assertSessionHasErrors('photo');

        $this->assertSame($oldPath, $user->refresh()->avatar_path);
        Storage::disk('profile_photos')->assertExists($oldPath);
    }

    public function test_a_user_cannot_replace_another_users_photo(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $this->actingAs($owner)->post(route('profile.photo.update'), [
            'photo' => $this->image(),
        ])->assertSessionHasNoErrors();
        $ownerPath = $owner->refresh()->avatar_path;

        $this->actingAs($other)->post(route('profile.photo.update'), [
            'photo' => $this->image('other.png'),
        ])->assertSessionHasNoErrors();

        $this->assertSame($ownerPath, $owner->refresh()->avatar_path);
        $this->assertNotSame($ownerPath, $other->refresh()->avatar_path);
        Storage::disk('profile_photos')->assertExists($ownerPath);
    }

    public function test_user_can_remove_their_own_photo(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('profile.photo.update'), [
            'photo' => $this->image(),
        ])->assertSessionHasNoErrors();
        $path = $user->refresh()->avatar_path;

        $this->actingAs($user)
            ->delete(route('profile.photo.destroy'))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertNull($user->refresh()->avatar_path);
        Storage::disk('profile_photos')->assertMissing($path);
        $this->actingAs($user)
            ->get(route('profile.demo'))
            ->assertInertia(fn ($page) => $page->where('account.avatarUrl', null));
    }

    public function test_photo_service_does_not_delete_old_photo_when_storage_fails(): void
    {
        $user = User::factory()->create();
        $oldPath = 'profile-photos/'.$user->id.'/existing.png';
        Storage::disk('profile_photos')->put($oldPath, base64_decode(self::PNG, true));
        $user->forceFill(['avatar_path' => $oldPath])->save();

        $this->expectException(\RuntimeException::class);

        try {
            app(ProfilePhotoService::class)->store(
                $user,
                new UploadedFile('/path/that/does/not/exist.png', 'broken.png', 'image/png', null, true),
            );
        } finally {
            $this->assertSame($oldPath, $user->refresh()->avatar_path);
            Storage::disk('profile_photos')->assertExists($oldPath);
        }
    }

    public function test_unsafe_stored_paths_are_never_served_or_deleted(): void
    {
        $user = User::factory()->create();

        $user->forceFill(['avatar_path' => 'profile-photos/../../.env'])->save();

        $this->get(route('profile.photo', $user))->assertNotFound();

        Storage::disk('profile_photos')->put('outside.txt', 'keep-me');
        $user->forceFill(['avatar_path' => 'outside.txt'])->save();

        $this->actingAs($user)
            ->delete(route('profile.photo.destroy'))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertNull($user->refresh()->avatar_path);
        Storage::disk('profile_photos')->assertExists('outside.txt');
    }

    public function test_s3_disk_resolves_with_environment_style_configuration(): void
    {
        config()->set('filesystems.disks.s3', [
            'driver' => 's3',
            'key' => 'test-key',
            'secret' => 'test-secret',
            'region' => 'ap-southeast-1',
            'bucket' => 'seimba-test-bucket',
            'url' => null,
            'endpoint' => 'https://example.r2.cloudflarestorage.com',
            'use_path_style_endpoint' => true,
            'throw' => false,
            'report' => false,
        ]);

        $this->assertInstanceOf(
            FilesystemAdapter::class,
            Storage::disk('s3'),
        );
    }

    public function test_storage_failure_does_not_update_avatar_path_or_delete_old_photo(): void
    {
        $user = User::factory()->create();
        $oldPath = 'profile-photos/'.$user->id.'/existing.png';
        Storage::disk('profile_photos')->put($oldPath, base64_decode(self::PNG, true));
        $user->forceFill(['avatar_path' => $oldPath])->save();

        $failedDisk = Mockery::mock(FilesystemAdapter::class);
        $failedDisk->shouldReceive('putFile')->once()->andReturn(false);
        Storage::shouldReceive('disk')->once()->with('profile_photos')->andReturn($failedDisk);

        try {
            app(ProfilePhotoService::class)->store($user, $this->image());
            $this->fail('Expected storage failure to throw.');
        } catch (\RuntimeException $exception) {
            $this->assertSame('Foto profil gagal disimpan ke storage.', $exception->getMessage());
        }

        $this->assertSame($oldPath, $user->refresh()->avatar_path);
    }

    public function test_new_file_is_removed_when_database_update_fails(): void
    {
        $user = User::factory()->create();
        $oldPath = 'profile-photos/'.$user->id.'/existing.png';
        Storage::disk('profile_photos')->put($oldPath, base64_decode(self::PNG, true));
        $user->forceFill(['avatar_path' => $oldPath])->save();

        User::saving(function (User $savingUser) use ($oldPath): void {
            if ($savingUser->avatar_path !== $oldPath) {
                throw new \RuntimeException('Simulated database failure.');
            }
        });

        try {
            try {
                app(ProfilePhotoService::class)->store($user, $this->image('replacement.png'));
                $this->fail('Expected database failure to throw.');
            } catch (\RuntimeException $exception) {
                $this->assertSame('Simulated database failure.', $exception->getMessage());
            }

            $this->assertSame($oldPath, $user->refresh()->avatar_path);
            $this->assertSame(
                [$oldPath],
                Storage::disk('profile_photos')->allFiles('profile-photos/'.$user->id),
            );
        } finally {
            User::flushEventListeners();
        }
    }

    public function test_missing_profile_photo_file_returns_not_found(): void
    {
        $user = User::factory()->create();
        $user->forceFill([
            'avatar_path' => 'profile-photos/'.$user->id.'/missing.png',
        ])->save();

        $this->get(route('profile.photo', $user))->assertNotFound();
    }

    public function test_photo_paths_outside_the_owner_directory_are_never_served_or_deleted(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $ownerPath = 'profile-photos/'.$owner->id.'/owner.png';
        Storage::disk('profile_photos')->put($ownerPath, base64_decode(self::PNG, true));

        $other->forceFill(['avatar_path' => $ownerPath])->save();

        $this->get(route('profile.photo', $other))->assertNotFound();

        $this->actingAs($other)
            ->delete(route('profile.photo.destroy'))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertNull($other->refresh()->avatar_path);
        Storage::disk('profile_photos')->assertExists($ownerPath);
    }

    public function test_nested_paths_inside_the_owner_directory_are_rejected(): void
    {
        $user = User::factory()->create();
        $nestedPath = 'profile-photos/'.$user->id.'/nested/photo.png';
        Storage::disk('profile_photos')->put($nestedPath, base64_decode(self::PNG, true));

        $user->forceFill(['avatar_path' => $nestedPath])->save();

        $this->get(route('profile.photo', $user))->assertNotFound();

        $this->actingAs($user)
            ->delete(route('profile.photo.destroy'))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertNull($user->refresh()->avatar_path);
        Storage::disk('profile_photos')->assertExists($nestedPath);
    }

    public function test_s3_disk_configuration_has_no_public_visibility_acl(): void
    {
        $config = config('filesystems.disks.s3');

        $this->assertIsArray($config);
        $this->assertArrayNotHasKey('visibility', $config);
    }
}
