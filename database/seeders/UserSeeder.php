<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\UserPreference;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing'])) {
            return;
        }

        $user = User::firstOrCreate(
            ['email' => 'demo@seimba.test'],
            [
                'name' => 'seimba',
                'password' => 'password',
                'email_verified_at' => now(),
            ]
        );

        if (! $user->preferences()->exists()) {
            UserPreference::factory()
                ->for($user)
                ->create();
        }
    }
}
