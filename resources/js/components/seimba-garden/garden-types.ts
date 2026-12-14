export type GardenItemId =
    | 'sage'
    | 'olive'
    | 'stones'
    | 'terracotta'
    | 'lantern'
    | 'pond';

export type GardenCatalogItem = {
    id: number;
    name: string;
    description: string;
    itemType: string;
    costPoints: number;
    assetKey: string;
    rarity: string;
    owned: boolean;
};

export type GardenState = {
    name: string;
    level: number;
    experience: number;
    stage: number;
    target: number;
    progress: number;
    plantedItems: string[];
    isWilted: boolean;
    lastActivityAt: string | null;
};

export type GardenPointsHistoryItem = {
    id: number;
    type: string;
    amount: number;
    description: string;
    createdAtLabel: string;
};

export type GardenPageProps = {
    garden: GardenState;
    points: number;
    pointsSummary: {
        balance: number;
        earned: number;
        spent: number;
    };
    catalog: GardenCatalogItem[];
    careCost: number;
    pointsHistory: GardenPointsHistoryItem[];
    userName: string;
};
