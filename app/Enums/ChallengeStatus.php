<?php

namespace App\Enums;

enum ChallengeStatus: string
{
    case InProgress = 'in_progress';
    case Completed = 'completed';
    case Failed = 'failed';

    public function label(): string
    {
        return match ($this) {
            self::InProgress => 'Berjalan',
            self::Completed => 'Selesai',
            self::Failed => 'Gagal',
        };
    }
}
