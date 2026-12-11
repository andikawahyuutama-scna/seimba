import {
    ListTodo,
    Smartphone,
    Smile,
    Sprout,
    type LucideIcon,
} from 'lucide-react';

export type DashboardMetric = {
    title: string;
    value: string;
    note: string;
    progress: number;
    icon: LucideIcon;
};

export type DashboardHabit = {
    title: string;
    days: number;
};

export const initialMetrics: DashboardMetric[] = [
    {
        title: 'Smart Task Planner',
        value: '3 / 5',
        note: '60% tugas hari ini',
        progress: 60,
        icon: ListTodo,
    },
    {
        title: 'Mood & Energy',
        value: '8 / 10',
        note: 'Fokus stabil • Baik',
        progress: 80,
        icon: Smile,
    },
    {
        title: 'Digital Detox Quest',
        value: '2 / 6',
        note: '48 poin terkumpul',
        progress: 33,
        icon: Smartphone,
    },
    {
        title: 'Tahap 3 • SEIMBA Garden',
        value: '70%',
        note: 'Taman Rindang',
        progress: 70,
        icon: Sprout,
    },
];

export const dashboardHabits: DashboardHabit[] = [
    { title: 'Hidrasi minimal 2 liter', days: 6 },
    { title: 'Jalan kaki 30 menit', days: 5 },
    { title: 'Tidur sebelum 23.00 WIB', days: 7 },
];

export const weekDays = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];

export function formatTaskNotificationSummary(items: string[]) {
    if (items.length === 2) {
        return items.join(' dan ');
    }
    if (items.length > 2) {
        return `${items.slice(0, -1).join(', ')}, dan ${items[items.length - 1]}`;
    }
    return items[0] ?? '';
}
