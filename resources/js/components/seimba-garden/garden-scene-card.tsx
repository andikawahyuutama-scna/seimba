import { Droplets, Sprout, Trees } from 'lucide-react';
import SeimbaGardenScene from '@/components/seimba-garden-scene';
import { stageNames } from './garden-constants';
import type { GardenCatalogItem } from './garden-types';
import { useGardenWiltStatus } from './use-garden-wilt-status';

type Props = {
    stage: number;
    gardenPoints: number;
    gardenGrowthPoints: number;
    gardenIsWilted: boolean;
    gardenLastActivityAt: string | null;
    plantedGardenItems: string[];
    catalog: GardenCatalogItem[];
    userName: string;
    careCost: number;
    busy: boolean;
    onCareGarden: () => void;
};

export default function GardenSceneCard({
    stage,
    gardenPoints,
    gardenGrowthPoints,
    gardenIsWilted,
    gardenLastActivityAt,
    plantedGardenItems,
    catalog,
    userName,
    careCost,
    busy,
    onCareGarden,
}: Props) {
    const stageLabel = stageNames[stage - 1] ?? stageNames[0];
    const isWilted = useGardenWiltStatus(
        gardenIsWilted,
        gardenLastActivityAt,
        plantedGardenItems.length > 0,
    );
    const plantedItemsList = catalog.filter((item) =>
        plantedGardenItems.includes(item.assetKey),
    );

    return (
        <section className="seimba-garden__card seimba-garden__main-card">
            <div className="seimba-garden__card-heading">
                <div className="seimba-garden__garden-name">
                    <span>
                        <Trees aria-hidden="true" />
                    </span>
                    <div>
                        <h2>
                            Taman {stageLabel} {userName}
                        </h2>
                        <p>
                            {isWilted
                                ? 'Tanaman layu · dapatkan poin untuk menyegarkan taman'
                                : `Tahap ${stage} · ${plantedGardenItems.length} item terpasang di taman`}
                        </p>
                    </div>
                </div>
                <button
                    className="seimba-garden__care-button"
                    type="button"
                    onClick={onCareGarden}
                    disabled={busy || gardenPoints < careCost}
                >
                    <Droplets aria-hidden="true" />
                    {busy ? 'Memproses...' : `Rawat Taman (-${careCost} Poin)`}
                </button>
            </div>
            <div className="seimba-garden__scene-frame">
                <SeimbaGardenScene
                    growthPoints={gardenGrowthPoints}
                    plantedItems={plantedGardenItems}
                    isWilted={isWilted}
                />
                <span
                    className={`seimba-garden__stage-pill${isWilted ? ' is-wilted' : ''}`}
                >
                    <Sprout aria-hidden="true" />
                    {isWilted
                        ? 'Tanaman layu'
                        : `Tahap ${stage} · ${stageLabel}`}
                </span>
            </div>
            <p className="seimba-garden__garden-caption">
                {isWilted
                    ? 'Taman layu setelah 12 jam tanpa aktivitas poin. Dapatkan poin untuk memulihkan dan menumbuhkannya kembali.'
                    : 'Setiap poin yang kamu dapatkan menambah XP dan menyegarkan taman. Tanaman akan layu setelah 12 jam tanpa aktivitas poin.'}
            </p>
            <div
                className="seimba-garden__planted-tags"
                aria-label="Item di taman"
            >
                {plantedItemsList.length > 0 ? (
                    plantedItemsList.map((item) => (
                        <span key={item.id}>{item.name}</span>
                    ))
                ) : (
                    <span>Belum ada item yang terpasang</span>
                )}
            </div>
        </section>
    );
}
