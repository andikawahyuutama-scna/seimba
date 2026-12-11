<?php

namespace App\Enums;

enum RecommendationStatus: string
{
    case Active = 'active';
    case Completed = 'completed';
    case Dismissed = 'dismissed';
    case Expired = 'expired';
}
