<?php

namespace Database\Seeders;

use App\Models\Challenge;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ChallengeSeeder extends Seeder
{
    /**
     * Official default Digital Detox Quest catalog. The title is the stable
     * identity used to keep existing challenge IDs and user progress intact.
     *
     * @var list<string>
     */
    public const OFFICIAL_TITLES = [
        'Take a Short Break',
        'Read for 15 Minutes',
        'Outdoor Activity',
        'Focus Session',
        'Notification-Free Time',
        'No-Screen Before Bed',
    ];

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
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ],
            [
                'title' => 'Read for 15 Minutes',
                'description' => 'Nikmati bacaan favorit tanpa berpindah aplikasi selama beberapa menit.',
                'category' => 'reading',
                'difficulty' => 'easy',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 30,
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ],
            [
                'title' => 'Outdoor Activity',
                'description' => 'Luangkan waktu di luar ruangan dan biarkan tubuh bergerak tanpa terganggu notifikasi.',
                'category' => 'outdoor',
                'difficulty' => 'medium',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 50,
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ],
            [
                'title' => 'Focus Session',
                'description' => 'Pilih satu aktivitas penting dan kerjakan dalam satu sesi fokus tanpa membuka media sosial.',
                'category' => 'focus',
                'difficulty' => 'medium',
                'target_value' => 2,
                'target_unit' => 'session',
                'points_reward' => 40,
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ],
            [
                'title' => 'Notification-Free Time',
                'description' => 'Matikan notifikasi sementara agar kamu bisa hadir penuh pada kegiatan yang sedang dilakukan.',
                'category' => 'notification',
                'difficulty' => 'easy',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 45,
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ],
            [
                'title' => 'No-Screen Before Bed',
                'description' => 'Jauhkan perangkat sebelum tidur untuk memberi waktu bagi tubuh beristirahat dengan tenang.',
                'category' => 'sleep',
                'difficulty' => 'medium',
                'target_value' => 1,
                'target_unit' => 'session',
                'points_reward' => 60,
                'starts_at' => null,
                'ends_at' => null,
                'is_active' => true,
            ],
        ];

        DB::transaction(function () use ($challenges): void {
            foreach ($challenges as $challenge) {
                // Match by the fixed official title so existing IDs and
                // user_challenges rows are preserved across repeated runs.
                Challenge::query()->updateOrCreate(
                    ['title' => $challenge['title']],
                    $challenge,
                );
            }
        });
    }
}
