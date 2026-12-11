import {
    Activity,
    BatteryLow,
    BookOpen,
    CheckCircle2,
    Focus,
    Smile,
    Sprout,
    Sunrise,
    Trees,
} from 'lucide-react';
import type { MoodName } from '@/components/seimba-demo-context';

export const moodOptions = [
    { name: 'Tenang', icon: Sprout },
    { name: 'Bahagia', icon: Smile },
    { name: 'Fokus', icon: Focus },
    { name: 'Lelah', icon: BatteryLow },
    { name: 'Tegang', icon: Sunrise },
] satisfies { name: MoodName; icon: typeof Activity }[];

export const chartDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const taskIcons = {
    focus: CheckCircle2,
    walk: Trees,
    study: BookOpen,
    other: Activity,
};

export const moodTopicLabels: Record<MoodName, string> = {
    Tenang: 'Ketenangan',
    Bahagia: 'Rasa Syukur',
    Fokus: 'Fokus',
    Lelah: 'Pemulihan',
    Tegang: 'Mengelola Stres',
};
