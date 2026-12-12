export type DetoxChallengeIcon =
    | 'cup'
    | 'book'
    | 'tree'
    | 'focus'
    | 'bell'
    | 'moon';

export type DetoxChallenge = {
    id: number;
    userChallengeId: number | null;
    title: string;
    description: string;
    category: string | null;
    difficulty: string | null;
    durationMinutes: number;
    targetSessions: number;
    completedSessions: number;
    rewardPoints: number;
    icon: DetoxChallengeIcon;
    status: string;
    started: boolean;
    startedAt: string | null;
    completedAt: string | null;
};

export type DetoxHistoryItem = {
    id: number;
    challengeTitle: string;
    timeLabel: string;
    points: number;
};

export type DetoxPageProps = {
    challenges: DetoxChallenge[];
    history: DetoxHistoryItem[];
    points: number;
    pointsSummary: {
        balance: number;
        earned: number;
        spent: number;
    };
    completedCount: number;
    totalCount: number;
    weeklyRewardPoints: number;
    streakDays: number;
    screenTimeLimitMinutes: number;
    dailyStepsTarget: number;
    timezone: string;
};
