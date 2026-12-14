import { Head, router, usePage } from '@inertiajs/react';
import { Flower2, Leaf } from 'lucide-react';
import { useState } from 'react';
import '../../css/seimba-garden.css';
import GardenCollectionCard from '@/components/seimba-garden/garden-collection-card';
import GardenRewardsCard from '@/components/seimba-garden/garden-rewards-card';
import GardenSceneCard from '@/components/seimba-garden/garden-scene-card';
import GardenSidebarStats from '@/components/seimba-garden/garden-sidebar-stats';
import type {
    GardenCatalogItem,
    GardenPageProps,
} from '@/components/seimba-garden/garden-types';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

function firstError(errors: Record<string, string>, fallback: string): string {
    return Object.values(errors)[0] ?? fallback;
}

export default function SeimbaGarden() {
    const page = usePage<GardenPageProps>();
    const { garden, points, catalog, careCost, userName } = page.props;
    const errors = (page.props.errors ?? {}) as Record<string, string>;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [notice, setNotice] = useState('');
    const [processing, setProcessing] = useState(false);

    const { stage, target, progress } = garden;

    const careGarden = () => {
        if (processing) {
            return;
        }

        setProcessing(true);
        router.post(
            '/seimba-garden/care',
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () =>
                    setNotice(
                        `Taman dirawat! ${careCost} poin digunakan dan pertumbuhan taman bertambah.`,
                    ),
                onError: (requestErrors: Record<string, string>) =>
                    setNotice(
                        firstError(
                            requestErrors,
                            'Poinmu belum cukup untuk merawat taman.',
                        ),
                    ),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const plantItem = (item: GardenCatalogItem) => {
        if (processing) {
            return;
        }

        setProcessing(true);
        router.post(
            `/seimba-garden/items/${item.id}/purchase`,
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () =>
                    setNotice(`${item.name} berhasil ditambahkan ke tamanmu.`),
                onError: (requestErrors: Record<string, string>) =>
                    setNotice(
                        firstError(
                            requestErrors,
                            'Item ini belum bisa ditambahkan ke tamanmu.',
                        ),
                    ),
                onFinish: () => setProcessing(false),
            },
        );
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
                                gardenPoints={points}
                                gardenGrowthPoints={garden.experience}
                                gardenIsWilted={garden.isWilted}
                                gardenLastActivityAt={garden.lastActivityAt}
                                plantedGardenItems={garden.plantedItems}
                                catalog={catalog}
                                userName={userName}
                                careCost={careCost}
                                busy={processing}
                                onCareGarden={careGarden}
                            />

                            <GardenSidebarStats
                                gardenPoints={points}
                                gardenGrowthPoints={garden.experience}
                                stage={stage}
                                target={target}
                                progress={progress}
                            />
                        </div>

                        <div className="seimba-garden__bottom-grid">
                            <GardenCollectionCard
                                gardenPoints={points}
                                items={catalog}
                                busy={processing}
                                onPlantItem={plantItem}
                            />

                            <GardenRewardsCard />
                        </div>

                        <p
                            className="seimba-garden__notice"
                            role="status"
                            aria-live="polite"
                        >
                            {errors.points ?? errors.item ?? notice}
                        </p>

                        <footer className="seimba-garden__footer">
                            <span>
                                <Flower2 aria-hidden="true" />
                                Data taman tersimpan pada akunmu.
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
