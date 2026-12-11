import { Droplets, Sprout, Trees } from 'lucide-react';
import type { GardenItemId } from '@/components/seimba-demo-context';
import SeimbaGardenScene from '@/components/seimba-garden-scene';
import { gardenItems, stageNames } from './garden-constants';

type Props = {
    stage: number;
    gardenPoints: number;
    gardenGrowthPoints: number;
    plantedGardenItems: GardenItemId[];
    onCareGarden: () => void;
};

export default function GardenSceneCard({
    stage,
    gardenPoints,
    gardenGrowthPoints,
    plantedGardenItems,
    onCareGarden,
}: Props) {
    const stageLabel = stageNames[stage - 1] ?? stageNames[0];
    const plantedItemsList = gardenItems.filter((item) =>
        plantedGardenItems.includes(item.id),
    );

    return (
        <section className="seimba-garden__card seimba-garden__main-card">
            <div className="seimba-garden__card-heading">
                <div className="seimba-garden__garden-name">
                    <span>
                        <Trees aria-hidden="true" />
                    </span>
                    <div>
                        <h2>Taman {stageLabel} Nadia</h2>
                        <p>
                            Tahap {stage} · {plantedGardenItems.length} item
                            terpasang di taman
                        </p>
                    </div>
                </div>
                <button
                    className="seimba-garden__care-button"
                    type="button"
                    onClick={onCareGarden}
                    disabled={gardenPoints < 30}
                >
                    <Droplets aria-hidden="true" />
                    Rawat Taman (-30 Poin)
                </button>
            </div>
            <div className="seimba-garden__scene-frame">
                <SeimbaGardenScene
                    growthPoints={gardenGrowthPoints}
                    plantedItems={plantedGardenItems}
                />
                <span className="seimba-garden__stage-pill">
                    <Sprout aria-hidden="true" />
                    Tahap {stage} · {stageLabel}
                </span>
            </div>
            <p className="seimba-garden__garden-caption">
                Tamanmu tumbuh subur dan tenang. Rawat kapan saja saat siap.
            </p>
            <div
                className="seimba-garden__planted-tags"
                aria-label="Item di taman"
            >
                {plantedItemsList.map((item) => (
                    <span key={item.id}>{item.name}</span>
                ))}
            </div>
        </section>
    );
}
