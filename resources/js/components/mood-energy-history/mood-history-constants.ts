import { Activity, Battery, Focus, Smile, Sprout } from 'lucide-react';
import type { MoodName } from '@/components/seimba-demo-context';

export const moods: MoodName[] = [
    'Tenang',
    'Bahagia',
    'Fokus',
    'Lelah',
    'Tegang',
];

export const moodIcons = {
    Tenang: Sprout,
    Bahagia: Smile,
    Fokus: Focus,
    Lelah: Battery,
    Tegang: Activity,
};

export function formatOneDecimal(value: number) {
    return value.toLocaleString('id-ID', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    });
}
