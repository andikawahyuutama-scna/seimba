<?php

namespace App\Policies;

use App\Models\User;
use App\Models\UserChallenge;

class UserChallengePolicy
{
    public function view(User $user, UserChallenge $participation): bool
    {
        return $participation->user_id === $user->id;
    }

    public function update(User $user, UserChallenge $participation): bool
    {
        return $participation->user_id === $user->id;
    }

    public function delete(User $user, UserChallenge $participation): bool
    {
        return $participation->user_id === $user->id;
    }
}
