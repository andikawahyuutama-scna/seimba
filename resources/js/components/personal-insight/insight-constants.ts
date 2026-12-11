import { Coffee, Moon, Sun } from 'lucide-react';

export const weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export const screenTimeHours = [4.3, 3.8, 4.1, 3.4, 3.6, 2.8, 3.2];
export const activityValues = [4, 5, 3, 6, 5, 3, 4];
export const chartX = [58, 156, 254, 352, 450, 548, 646];

export const habitProgress = [
    {
        title: 'Jeda Layar Sore',
        progress: 86,
        change: '+12%',
        color: 'sage',
    },
    {
        title: 'Fokus Pagi Tanpa Notifikasi',
        progress: 78,
        change: '+8%',
        color: 'olive',
    },
    {
        title: 'Aktivitas Luar Ruangan',
        progress: 65,
        change: '+15%',
        color: 'moss',
    },
    {
        title: 'Tidur Tanpa Layar',
        progress: 90,
        change: '6/7 hari',
        color: 'forest',
    },
];

export const recommendations = [
    {
        title: 'Kurangi Screen Time Malam',
        description:
            'Letakkan gawai 45 menit sebelum tidur untuk menjaga energi pagi tetap tinggi.',
        icon: Moon,
    },
    {
        title: 'Jadwalkan Jeda 10 Menit',
        description:
            'Sisipkan jeda singkat di sela sesi kerja siang agar fokus tidak cepat turun.',
        icon: Coffee,
    },
    {
        title: 'Pertahankan Rutinitas Pagi',
        description:
            'Konsistensi check-in pagi sudah sangat baik—lanjutkan ritme ini di akhir pekan.',
        icon: Sun,
    },
];

export function getScreenTimeY(value: number) {
    return 142 - ((value - 1) / 4) * 104;
}

export function createLinePath(values: number[]) {
    return values
        .map(
            (value, index) =>
                `${index === 0 ? 'M' : 'L'} ${chartX[index]} ${getScreenTimeY(value)}`,
        )
        .join(' ');
}
