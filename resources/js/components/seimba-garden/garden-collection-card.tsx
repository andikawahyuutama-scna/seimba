import { CircleCheck } from 'lucide-react';
import type { GardenItemId } from '@/components/seimba-demo-context';
import { gardenItems, type GardenCatalogItem } from './garden-constants';

type Props = {
    gardenPoints: number;
    plantedGardenItems: GardenItemId[];
    onPlantItem: (item: GardenCatalogItem) => void;
};

export default function GardenCollectionCard({
    gardenPoints,
    plantedGardenItems,
    onPlantItem,
}: Props) {
    return (
        <section className="seimba-garden__card seimba-garden__collection-card">
            <div className="seimba-garden__section-heading">
                <div>
                    <h2>Item koleksi taman</h2>
                    <p>Tukar poin untuk menghias tamanmu</p>
                </div>
                <span>{plantedGardenItems.length} terpasang</span>
            </div>
            <div className="seimba-garden__collection-grid">
                {gardenItems.map((item) => {
                    const Icon = item.icon;
                    const isPlanted = plantedGardenItems.includes(item.id);

                    return (
                        <article
                            className={`seimba-garden__item${isPlanted ? ' is-planted' : ''}`}
                            key={item.id}
                        >
                            <span className="seimba-garden__item-icon">
                                <Icon aria-hidden="true" />
                            </span>
                            <div className="seimba-garden__item-copy">
                                <h3>{item.name}</h3>
                                <p>{item.description}</p>
                            </div>
                            <div className="seimba-garden__item-action">
                                <span>{item.cost} Poin</span>
                                {isPlanted ? (
                                    <span className="seimba-garden__planted-badge">
                                        <CircleCheck aria-hidden="true" />
                                        Terpasang
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => onPlantItem(item)}
                                        disabled={gardenPoints < item.cost}
                                    >
                                        Tukar
                                    </button>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
