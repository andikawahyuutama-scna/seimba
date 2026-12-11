<?php

namespace App\Enums;

enum TaskCategory: string
{
    case Study = 'study';
    case Work = 'work';
    case Personal = 'personal';
    case Exercise = 'exercise';
    case Rest = 'rest';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Study => 'Study',
            self::Work => 'Work',
            self::Personal => 'Personal',
            self::Exercise => 'Exercise',
            self::Rest => 'Rest',
            self::Other => 'Other',
        };
    }

    public static function fromLabel(string $label): self
    {
        return match ($label) {
            'Study' => self::Study,
            'Work' => self::Work,
            'Personal' => self::Personal,
            'Exercise' => self::Exercise,
            'Rest' => self::Rest,
            default => self::Other,
        };
    }
}
