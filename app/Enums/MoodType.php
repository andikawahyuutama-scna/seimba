<?php

namespace App\Enums;

enum MoodType: string
{
    case Tenang = 'Tenang';
    case Bahagia = 'Bahagia';
    case Fokus = 'Fokus';
    case Lelah = 'Lelah';
    case Tegang = 'Tegang';

    /**
     * @return list<string>
     */
    public static function labels(): array
    {
        return array_map(
            static fn (self $mood): string => $mood->value,
            self::cases(),
        );
    }
}
