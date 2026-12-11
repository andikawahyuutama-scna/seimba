import { Head } from '@inertiajs/react';
import { Flower2, Leaf } from 'lucide-react';
import { useState } from 'react';
import '../../css/seimba-garden.css';
import { type GardenCatalogItem } from '@/components/seimba-garden/garden-constants';
import GardenCollectionCard from '@/components/seimba-garden/garden-collection-card';
import GardenRewardsCard from '@/components/seimba-garden/garden-rewards-card';
import GardenSceneCard from '@/components/seimba-garden/garden-scene-card';
import GardenSidebarStats from '@/components/seimba-garden/garden-sidebar-stats';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import { useSeimbaDemoTasks } from '@/components/seimba-demo-context';
import { getGardenProgress } from '@/components/seimba-garden-scene';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

export default function SeimbaGarden() {
    const {
        gardenPoints,
        gardenGrowthPoints,
        plantedGardenItems,
        careForGarden,
        unlockGardenItem,
    } = useSeimbaDemoTasks();

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [notice, setNotice] = useState('');

    const { stage, target, progress } = getGardenProgress(gardenGrowthPoints);

    const careGarden = () => {
        if (careForGarden()) {
            setNotice(
                'Taman dirawat! 30 poin digunakan dan pertumbuhan taman bertambah.',
            );
        } else {
            setNotice('Poinmu belum cukup untuk merawat taman.');
        }
    };

    const plantItem = (item: GardenCatalogItem) => {
        if (unlockGardenItem(item.id, item.cost)) {
            setNotice(`${item.name} berhasil ditambahkan ke tamanmu.`);
        } else {
            setNotice(
                gardenPoints < item.cost
                    ? 'Poinmu belum cukup untuk menukar item ini.'
                    : `${item.name} sudah ada di tamanmu.`,
            );
        }
    };

    return (
        <>
            <Head title="SEIMBA Garden" />
            <div className="seimba-dashboard seimba-garden-page">
                <SeimbaSidebar
                    activePage="seimba-garden"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />
                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header seimba-garden__header">
                        <div>
                            <span>RITME GARDEN</span>
                            <h1>Taman Virtual & Koleksi</h1>
                            <p>
                                Setiap langkah positif menumbuhkan taman
                                mini—tumbuh pelan sesuai ritmemu, tanpa tekanan.
                            </p>
                        </div>
                        <div className="seimba-garden__header-actions seimba-dashboard__header-actions">
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="seimba-garden__content">
                        <div className="seimba-garden__top-grid">
                            <GardenSceneCard
                                stage={stage}
                                gardenPoints={gardenPoints}
                                gardenGrowthPoints={gardenGrowthPoints}
                                plantedGardenItems={plantedGardenItems}
                                onCareGarden={careGarden}
                            />

                            <GardenSidebarStats
                                gardenPoints={gardenPoints}
                                gardenGrowthPoints={gardenGrowthPoints}
                                stage={stage}
                                target={target}
                                progress={progress}
                            />
                        </div>

                        <div className="seimba-garden__bottom-grid">
                            <GardenCollectionCard
                                gardenPoints={gardenPoints}
                                plantedGardenItems={plantedGardenItems}
                                onPlantItem={plantItem}
                            />

                            <GardenRewardsCard />
                        </div>

                        <p
                            className="seimba-garden__notice"
                            role="status"
                            aria-live="polite"
                        >
                            {notice}
                        </p>

                        <footer className="seimba-garden__footer">
                            <span>
                                <Flower2 aria-hidden="true" />
                                Data taman ini demo dan tersimpan selama sesi.
                            </span>
                            <span>
                                <Leaf aria-hidden="true" />
                                Satu langkah kecil tetap berarti.
                            </span>
                        </footer>
                    </div>
                </main>
            </div>
            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
