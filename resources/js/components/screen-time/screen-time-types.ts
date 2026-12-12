export type ScreenTimeAppUsage = {
    id: number;
    appName: string;
    category: string | null;
    categoryLabel: string;
    durationMinutes: number;
    durationLabel: string;
};

export type ScreenTimeEntry = {
    id: number;
    recordedDate: string;
    dateLabel: string;
    totalDurationMinutes: number;
    totalLabel: string;
    sourceType: string;
    notes: string;
    appUsages: ScreenTimeAppUsage[];
};

export type ScreenTimeCategorySummary = {
    key: string;
    label: string;
    minutes: number;
    percent: number;
};

export type ScreenTimeSeries = {
    labels: string[];
    dates: string[];
    values: number[];
    total: number;
    average: number;
    hasData: boolean;
};

export type ScreenTimeSummary = {
    todayMinutes: number;
    limitMinutes: number;
    remainingMinutes: number;
    overLimit: boolean;
    yesterdayMinutes: number;
    todayChangePercent: number | null;
    average7: number;
    average30: number;
    weekChangePercent: number | null;
    trackedDays7: number;
    trackedDays30: number;
};

export type ScreenTimeCategoryOption = {
    value: string;
    label: string;
};

export type ScreenTimePageProps = {
    todayEntry: ScreenTimeEntry | null;
    history: ScreenTimeEntry[];
    summary: ScreenTimeSummary;
    chart: {
        sevenDays: ScreenTimeSeries;
        thirtyDays: ScreenTimeSeries;
    };
    categories: {
        today: ScreenTimeCategorySummary[];
        sevenDays: ScreenTimeCategorySummary[];
        thirtyDays: ScreenTimeCategorySummary[];
    };
    categoryOptions: ScreenTimeCategoryOption[];
    today: string;
    timezone: string;
};

export type ScreenTimeAppRow = {
    key: string;
    appName: string;
    category: string;
    durationMinutes: string;
};

export type ScreenTimePeriod = 'today' | 'sevenDays' | 'thirtyDays';

export function splitMinutes(totalMinutes: number): {
    hours: string;
    minutes: string;
} {
    const safeMinutes = Math.max(0, Math.round(totalMinutes));

    return {
        hours: safeMinutes >= 60 ? String(Math.floor(safeMinutes / 60)) : '',
        minutes: String(safeMinutes % 60),
    };
}

export function formatMinutes(minutes: number): string {
    const value = Math.max(0, Math.round(minutes));

    if (value < 60) {
        return `${value} menit`;
    }

    const hours = Math.floor(value / 60);
    const remaining = value % 60;

    return remaining > 0 ? `${hours}j ${remaining}m` : `${hours}j`;
}

export function formatChange(percent: number | null): string {
    if (percent === null) {
        return '—';
    }

    const prefix = percent > 0 ? '+' : '';

    return `${prefix}${percent}%`;
}

export function formatHoursAxis(minutes: number): string {
    if (minutes <= 0) {
        return '0j';
    }

    const hours = minutes / 60;

    return `${Math.round(hours * 10) / 10}j`;
}

export function categoryColor(key: string): string {
    switch (key) {
        case 'social_media':
            return '#b27454';
        case 'entertainment':
            return '#c9a35a';
        case 'productivity':
            return '#536840';
        case 'education':
            return '#7d8f5a';
        case 'communication':
            return '#8c9b6e';
        default:
            return '#b9c5a1';
    }
}
