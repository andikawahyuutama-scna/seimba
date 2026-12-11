<?php

namespace App\Enums;

enum ScreenTimeCategory: string
{
    case SocialMedia = 'social_media';
    case Entertainment = 'entertainment';
    case Productivity = 'productivity';
    case Education = 'education';
    case Communication = 'communication';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::SocialMedia => 'Media Sosial',
            self::Entertainment => 'Hiburan',
            self::Productivity => 'Produktif',
            self::Education => 'Edukasi',
            self::Communication => 'Komunikasi',
            self::Other => 'Lainnya',
        };
    }
}
