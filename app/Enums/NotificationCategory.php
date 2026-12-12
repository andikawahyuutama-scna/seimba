<?php

namespace App\Enums;

enum NotificationCategory: string
{
    case Tasks = 'tasks';
    case CheckIns = 'check_ins';
    case ScreenTime = 'screen_time';
    case Habits = 'habits';
    case Insights = 'insights';
    case System = 'system';

    public function label(): string
    {
        return match ($this) {
            self::Tasks => 'Tugas & tenggat',
            self::CheckIns => 'Check-in harian',
            self::ScreenTime => 'Screen time',
            self::Habits => 'Kebiasaan digital',
            self::Insights => 'Insight mingguan',
            self::System => 'Sistem',
        };
    }

    public function icon(): string
    {
        return match ($this) {
            self::Tasks => 'list-todo',
            self::CheckIns => 'smile',
            self::ScreenTime => 'smartphone',
            self::Habits => 'leaf',
            self::Insights => 'sparkles',
            self::System => 'bell',
        };
    }

    public static function tryFromLabel(string $label): ?self
    {
        foreach (self::cases() as $case) {
            if ($case->label() === $label) {
                return $case;
            }
        }

        return null;
    }
}
