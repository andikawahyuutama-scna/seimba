<?php

namespace App\Enums;

enum RecommendationType: string
{
    case CheckIn = 'check_in';
    case Rest = 'rest';
    case Focus = 'focus';
    case TaskPriority = 'task_priority';
    case ScreenTime = 'screen_time';
    case PositiveHabit = 'positive_habit';

    public function label(): string
    {
        return match ($this) {
            self::CheckIn => 'Check-in',
            self::Rest => 'Istirahat',
            self::Focus => 'Fokus',
            self::TaskPriority => 'Prioritas Tugas',
            self::ScreenTime => 'Screen Time',
            self::PositiveHabit => 'Kebiasaan Positif',
        };
    }
}
