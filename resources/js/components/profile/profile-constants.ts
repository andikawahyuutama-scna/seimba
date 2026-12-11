export type ReminderKey = 'morning' | 'screenBreak' | 'weeklyInsight';
export type ReminderPreferences = Record<ReminderKey, boolean>;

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
    title: string;
    description: string;
}[] = [
    {
        key: 'morning',
        title: 'Pengingat check-in pagi',
        description: 'Setiap hari pukul 08.00 WIB',
    },
    {
        key: 'screenBreak',
        title: 'Jeda layar sore',
        description: 'Peringatan saat screen time > 4 jam',
    },
    {
        key: 'weeklyInsight',
        title: 'Ringkasan insight mingguan',
        description: 'Setiap Minggu malam',
    },
];

export function getInitials(name: string) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}
