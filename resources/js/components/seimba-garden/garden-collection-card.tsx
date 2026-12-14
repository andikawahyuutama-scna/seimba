import { CircleCheck } from 'lucide-react';
import { gardenItemIcon } from './garden-constants';
import type { GardenCatalogItem } from './garden-types';

type Props = {
    gardenPoints: number;
    items: GardenCatalogItem[];
    busy: boolean;
    onPlantItem: (item: GardenCatalogItem) => void;
};

export default function GardenCollectionCard({
    gardenPoints,
    items,
    busy,
    onPlantItem,
}: Props) {
    const ownedCount = items.filter((item) => item.owned).length;

    return (
        <section className="seimba-garden__card seimba-garden__collection-card">
            <div className="seimba-garden__section-heading">
                <div>
                    <h2>Item koleksi taman</h2>
                    <p>Tukar poin untuk menghias tamanmu</p>
                </div>
                <span>{ownedCount} terpasang</span>
            </div>
            <div className="seimba-garden__collection-grid">
                {items.map((item) => {
                    const Icon = gardenItemIcon(item.assetKey, item.itemType);

                    return (
                        <article
                            className={`seimba-garden__item${item.owned ? ' is-planted' : ''}`}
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
                                <span>{item.costPoints} Poin</span>
                                {item.owned ? (
                                    <span className="seimba-garden__planted-badge">
                                        <CircleCheck aria-hidden="true" />
                                        Terpasang
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => onPlantItem(item)}
                                        disabled={
                                            busy ||
                                            gardenPoints < item.costPoints
                                        }
                                    >
                                        Tukar
                                    </button>
                                )}
                            </div>
                        </article>
                    );
                })}
                {items.length === 0 && (
                    <p className="seimba-garden__collection-empty">
                        Belum ada item taman yang bisa ditukar saat ini. Item
                        baru akan muncul di sini saat katalog diperbarui.
                    </p>
                )}
            </div>
        </section>
    );
}
