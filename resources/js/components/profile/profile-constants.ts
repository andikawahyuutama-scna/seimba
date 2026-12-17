export type ReminderKey =
    | 'morning'
    | 'screenBreak'
    | 'weeklyInsight'
    | 'upcomingTasks'
    | 'overdueTasks'
    | 'workBreak'
    | 'digitalHabits';
export type ReminderPreferences = Record<ReminderKey, boolean>;

export type PreferenceOption = {
    value: string;
    label: string;
};

export type PreferenceFormValues = {
    timezone: string;
    notifications: boolean;
    reminder_enabled: boolean;
    daily_goal_minutes: number;
    preferred_work_duration: number;
    preferred_break_duration: number;
    daily_screen_time_limit_minutes: number;
    daily_check_in_time: string;
    quiet_hours_enabled: boolean;
    quiet_hours_start: string;
    quiet_hours_end: string;
    daily_reminder_limit: number;
};

export type ReminderCategoryValues = Record<string, boolean>;

export type ProfileFormValues = {
    name: string;
    focus: string;
    goal: string;
    reminderTime: string;
    hobby: string;
    age: string;
    height: string;
    weight: string;
    email: string;
};

export const reminderItems: {
    key: ReminderKey;
    preferenceKey: string;
    title: string;
    description: string;
}[] = [
    {
        key: 'morning',
        preferenceKey: 'daily_check_in',
        title: 'Pengingat check-in pagi',
        description: 'Sesuai jam check-in pilihanmu',
    },
    {
        key: 'upcomingTasks',
        preferenceKey: 'upcoming_tasks',
        title: 'Tugas mendekati tenggat',
        description: 'Pengingat 24 jam sebelum tenggat',
    },
    {
        key: 'overdueTasks',
        preferenceKey: 'overdue_tasks',
        title: 'Tugas melewati tenggat',
        description: 'Pengingat harian untuk tugas terlambat',
    },
    {
        key: 'workBreak',
        preferenceKey: 'work_break',
        title: 'Jeda kerja',
        description: 'Saran jeda setelah satu blok fokus',
    },
    {
        key: 'screenBreak',
        preferenceKey: 'screen_time',
        title: 'Jeda layar sore',
        description: 'Peringatan saat screen time melewati batas',
    },
    {
        key: 'digitalHabits',
        preferenceKey: 'digital_habits',
        title: 'Kebiasaan digital',
        description: 'Dorongan aktivitas offline di sore hari',
    },
    {
        key: 'weeklyInsight',
        preferenceKey: 'weekly_insight',
        title: 'Ringkasan insight mingguan',
        description: 'Setiap Minggu malam',
    },
];

export type ProfileDetails = {
    phone: string | null;
    focus: string | null;
    goal: string | null;
    reminder_time: string | null;
    hobby: string | null;
    age: number | null;
    height: number | null;
    weight: number | null;
};

export type ProfilePageProps = {
    profileDetails?: ProfileDetails;
    account: {
        name: string;
        email: string;
        avatarUrl?: string | null;
        joinedAt: string | null;
        joinedLabel: string | null;
        stats: {
            streakDays: number;
            consistency: number;
            challenges: number;
        };
    };
    preferences: PreferenceFormValues & {
        reminder_categories: ReminderCategoryValues;
    };
    privacy: {
        consents: {
            category: string;
            label: string;
            description: string;
            allowed: boolean;
            consentedAt: string | null;
            revokedAt: string | null;
            version: string | null;
        }[];
        categories: { key: string; label: string; description: string }[];
    };
    options: {
        timezones: PreferenceOption[];
        reminderCategories: {
            value: string;
            label: string;
            description: string;
        }[];
    };
};

export function getInitials(name: string) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}
