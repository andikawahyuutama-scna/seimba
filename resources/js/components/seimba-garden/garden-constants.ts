import {
    Box,
    Flower2,
    Lamp,
    Leaf,
    Sprout,
    Trees,
    Waves,
    type LucideIcon,
} from 'lucide-react';

export const stageNames = ['Tunas', 'Muda', 'Rindang', 'Suaka Hijau'];

const assetIcons: Record<string, LucideIcon> = {
    sage: Leaf,
    olive: Trees,
    stones: Sprout,
    terracotta: Flower2,
    lantern: Lamp,
    pond: Waves,
};

const typeIcons: Record<string, LucideIcon> = {
    plant: Leaf,
    decor: Flower2,
    structure: Trees,
};

export function gardenItemIcon(
    assetKey: string,
    itemType?: string,
): LucideIcon {
    return (
        assetIcons[assetKey] ??
        (itemType !== undefined ? typeIcons[itemType] : undefined) ??
        Box
    );
}
