import {
    Bell,
    BookOpen,
    Coffee,
    Focus,
    Moon,
    Smartphone,
    TreePine,
} from 'lucide-react';
import type { DetoxChallenge } from '@/components/seimba-demo-context';

export type ChallengeFilter = 'Semua' | 'Aktif' | 'Selesai';

export const challengeIcons = {
    cup: Coffee,
    book: BookOpen,
    tree: TreePine,
    focus: Focus,
    bell: Bell,
    moon: Moon,
} satisfies Record<DetoxChallenge['icon'], typeof Smartphone>;

export const detoxFilters: ChallengeFilter[] = ['Semua', 'Aktif', 'Selesai'];
