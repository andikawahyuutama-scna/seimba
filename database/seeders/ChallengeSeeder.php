<?php

namespace Database\Seeders;

use App\Models\Challenge;
use Illuminate\Database\Seeder;

class ChallengeSeeder extends Seeder
{
    public function run(): void
    {
        $challenges = [
            [
                'title' => 'Take a Short Break',
                'description' => 'Jauhkan pandangan dari layar sejenak, regangkan bahu, dan minum air agar mata serta pikiran kembali segar.',
                'category' => 'break',
                'difficulty' => 'easy',
                'target_value' => 3,
                'target_unit' => 'session',
                'points_reward' => 20,
            ],
            [
                'title' => 'Read for 15 Minutes',
                'description' => 'Nikmati bacaan favorit tanpa berpindah aplikasi selama beberapa menit.',
                'category' => 'reading',
                'difficulty' => 'easy',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 30,
            ],
            [
                'title' => 'Outdoor Activity',
                'description' => 'Luangkan waktu di luar ruangan dan biarkan tubuh bergerak tanpa terganggu notifikasi.',
                'category' => 'outdoor',
                'difficulty' => 'medium',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 50,
            ],
            [
                'title' => 'Focus Session',
                'description' => 'Pilih satu aktivitas penting dan kerjakan dalam satu sesi fokus tanpa membuka media sosial.',
                'category' => 'focus',
                'difficulty' => 'medium',
                'target_value' => 2,
                'target_unit' => 'session',
                'points_reward' => 40,
            ],
            [
                'title' => 'Notification-Free Time',
                'description' => 'Matikan notifikasi sementara agar kamu bisa hadir penuh pada kegiatan yang sedang dilakukan.',
                'category' => 'notification',
                'difficulty' => 'easy',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 45,
            ],
            [
                'title' => 'No-Screen Before Bed',
                'description' => 'Jauhkan perangkat sebelum tidur untuk memberi waktu bagi tubuh beristirahat dengan tenang.',
                'category' => 'sleep',
                'difficulty' => 'medium',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 60,
            ],
        ];

        foreach ($challenges as $challenge) {
            Challenge::query()->updateOrCreate(
                ['title' => $challenge['title']],
                $challenge + ['is_active' => true],
            );
        }
    }
}
