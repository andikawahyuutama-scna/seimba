import {
    Flower2,
    Lamp,
    Leaf,
    Sprout,
    Trees,
    Waves,
} from 'lucide-react';
import type { GardenItemId } from '@/components/seimba-demo-context';

export type GardenCatalogItem = {
    id: GardenItemId;
    name: string;
    description: string;
    cost: number;
    icon: typeof Leaf;
};

export const gardenItems: GardenCatalogItem[] = [
    {
        id: 'sage',
        name: 'Pakis Sage',
        description: 'Menghijaukan sudut teduh',
        cost: 60,
        icon: Leaf,
    },
    {
        id: 'olive',
        name: 'Pohon Zaitun',
        description: 'Simbol ketenangan harian',
        cost: 100,
        icon: Trees,
    },
    {
        id: 'stones',
        name: 'Batu Pijakan',
        description: 'Jalur refleksi pagi',
        cost: 70,
        icon: Sprout,
    },
    {
        id: 'terracotta',
        name: 'Pot Terakota',
        description: 'Sentuhan hangat alami',
        cost: 50,
        icon: Flower2,
    },
    {
        id: 'lantern',
        name: 'Lentera Taman',
        description: 'Cahaya lembut sore hari',
        cost: 80,
        icon: Lamp,
    },
    {
        id: 'pond',
        name: 'Kolam Teratai',
        description: 'Suasana air yang menenangkan',
        cost: 120,
        icon: Waves,
    },
];

export const stageNames = ['Tunas', 'Muda', 'Rindang', 'Suaka Hijau'];