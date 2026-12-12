<?php

namespace App\Enums;

enum PointsTransactionType: string
{
    case Earn = 'earn';
    case Spend = 'spend';

    public function label(): string
    {
        return match ($this) {
            self::Earn => 'Poin masuk',
            self::Spend => 'Poin keluar',
        };
    }
}
