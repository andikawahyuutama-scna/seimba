export type InsightRange = {
    startDate: string;
    endDate: string;
    days: number;
    label: string;
    previousStartDate: string;
    previousEndDate: string;
};

export type InsightConsent = {
    category: string;
    label: string;
    allowed: boolean;
    consentedAt: string | null;
    revokedAt: string | null;
};

export type InsightTaskStats = {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
    completionRate: number;
    completedInRange: number;
    completedPreviousPeriod: number;
    changePercent: number | null;
};

export type InsightScreenTimeStats = {
    totalMinutes: number;
    averageMinutes: number | null;
    limitMinutes: number;
    trackedDays: number;
    overLimitDays: number;
    previousAverageMinutes: number | null;
    changePercent: number | null;
};

export type InsightCheckInStats = {
    totalInRange: number;
    trackedDays: number;
    averageEnergy: number | null;
    averageFocus: number | null;
    dominantMood: string | null;
    energyChangePercent: number | null;
    focusChangePercent: number | null;
    trend: 'up' | 'down' | 'flat' | 'insufficient';
};

export type InsightChallengeStats = {
    total: number;
    completed: number;
    inProgress: number;
    completionRate: number;
    completedInRange: number;
};

export type InsightPointsStats = {
    balance: number;
    earned: number;
    spent: number;
    earnedInRange: number;
};

export type InsightGardenStats = {
    hasGarden: boolean;
    level: number;
    experience: number;
    stage: number;
    target: number;
    progress: number;
};

export type InsightStats = {
    tasks: InsightTaskStats;
    screenTime: InsightScreenTimeStats;
    checkIns: InsightCheckInStats;
    challenges: InsightChallengeStats;
    points: InsightPointsStats;
    garden: InsightGardenStats;
};

export type MoodSeriesPoint = {
    date: string;
    label: string;
    mood: string | null;
    energy: number | null;
    focus: number | null;
    hasCheckIn: boolean;
};

export type ScreenTimeSeriesPoint = {
    date: string;
    label: string;
    minutes: number | null;
    hasData: boolean;
};

export type ProductivitySeriesPoint = {
    date: string;
    label: string;
    completedTasks: number;
    activities: number;
    offlineMinutes: number;
};

export type MoodSummary = {
    totalCheckIns: number;
    averageEnergy: number | null;
    averageFocus: number | null;
    dominantMood: string | null;
    energyChangePercent: number | null;
    focusChangePercent: number | null;
    trend: 'up' | 'down' | 'flat' | 'insufficient';
    hasData: boolean;
};

export type InsightScreenTimeSummary = {
    totalMinutes: number;
    averageMinutes: number | null;
    limitMinutes: number;
    trackedDays: number;
    overLimitDays: number;
    previousAverageMinutes: number | null;
    changePercent: number | null;
    hasData: boolean;
};

export type ProductivitySummary = {
    completedTasks: number;
    completedPreviousPeriod: number;
    changePercent: number | null;
    pendingTasks: number;
    overdueTasks: number;
    activityCount: number;
    offlineMinutes: number;
    hasData: boolean;
};

export type InsightHabit = {
    title: string;
    progress: number;
    change: string;
    color: string;
};

export type InsightRecommendation = {
    id: number;
    type: string | null;
    typeLabel: string | null;
    title: string;
    message: string;
    rationale: string | null;
    priority: string | null;
    priorityLabel: string | null;
    status: string | null;
    generatedAt: string | null;
    expiresAt: string | null;
};

export type InsightReflection = {
    id: number;
    mood: string;
    energy: number;
    focus: number;
    note: string;
    dateLabel: string;
    timeLabel: string;
    timestamp: number;
    checkInDate: string;
};

export type InsightEmptyState = {
    hasAnyData: boolean;
    hasCheckInData: boolean;
    hasScreenTimeData: boolean;
    hasProductivityData: boolean;
    hasChallengeData: boolean;
    insufficientHistory: boolean;
    message: string | null;
};

export type PersonalInsightPageProps = {
    range: InsightRange;
    stats: InsightStats;
    mood: {
        series: MoodSeriesPoint[];
        summary: MoodSummary;
    };
    screenTime: {
        series: ScreenTimeSeriesPoint[];
        summary: InsightScreenTimeSummary;
    };
    productivity: {
        series: ProductivitySeriesPoint[];
        summary: ProductivitySummary;
    };
    habits: InsightHabit[];
    reflections: InsightReflection[];
    recommendations: InsightRecommendation[];
    consent: InsightConsent[];
    empty: InsightEmptyState;
    meta: {
        timezone: string;
        generatedAt: string;
    };
};

export const insightRangeOptions = [7, 30, 90] as const;

export function formatInsightMinutes(minutes: number | null): string {
    if (minutes === null) {
        return '—';
    }

    const value = Math.max(0, Math.round(minutes));

    if (value < 60) {
        return `${value}m`;
    }

    const hours = Math.floor(value / 60);
    const remaining = value % 60;

    return remaining > 0 ? `${hours}j ${remaining}m` : `${hours}j`;
}

export function formatInsightChange(percent: number | null): string {
    if (percent === null) {
        return '—';
    }

    return `${percent > 0 ? '+' : ''}${percent}%`;
}
