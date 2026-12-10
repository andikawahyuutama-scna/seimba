import { Head, Link, usePage } from '@inertiajs/react';
import {
    Bell,
    Check,
    CircleCheck,
    Droplets,
    Flower2,
    Leaf,
    Lamp,
    Sprout,
    Trees,
    Waves,
} from 'lucide-react';
import { useState } from 'react';
import '../../css/seimba-garden.css';
import {
    useSeimbaDemoTasks,
    type GardenItemId,
} from '@/components/seimba-demo-context';
import SeimbaGardenScene, {
    getGardenProgress,
} from '@/components/seimba-garden-scene';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaSidebar from '@/components/seimba-sidebar';

const gardenItems: {
    id: GardenItemId;
    name: string;
    description: string;
    cost: number;
    icon: typeof Leaf;
}[] = [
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

const stageNames = ['Tunas', 'Muda', 'Rindang', 'Suaka Hijau'];

export default function SeimbaGarden() {
    const { auth } = usePage().props;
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
    const userName = auth.user?.name || 'Nadia Kusuma';
    const initials = userName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    const careGarden = () => {
        if (careForGarden()) {
            setNotice(
                'Taman dirawat! 30 poin digunakan dan pertumbuhan taman bertambah.',
            );
        } else {
            setNotice('Poinmu belum cukup untuk merawat taman.');
        }
    };

    const plantItem = (item: (typeof gardenItems)[number]) => {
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
                            <h1>Taman Virtual &amp; Koleksi</h1>
                            <p>
                                Setiap langkah positif menumbuhkan taman
                                mini—tumbuh pelan sesuai ritmemu, tanpa tekanan.
                            </p>
                        </div>
                        <div className="seimba-garden__header-actions">
                            <button
                                type="button"
                                aria-label="Notifikasi"
                                title="Notifikasi"
                            >
                                <Bell aria-hidden="true" />
                            </button>
                            <span aria-label={`Akun ${userName}`}>
                                {initials}
                            </span>
                        </div>
                    </header>

                    <div className="seimba-garden__content">
                        <div className="seimba-garden__top-grid">
                            <section className="seimba-garden__card seimba-garden__main-card">
                                <div className="seimba-garden__card-heading">
                                    <div className="seimba-garden__garden-name">
                                        <span>
                                            <Trees aria-hidden="true" />
                                        </span>
                                        <div>
                                            <h2>
                                                Taman {stageNames[stage - 1]}{' '}
                                                Nadia
                                            </h2>
                                            <p>
                                                Tahap {stage} ·{' '}
                                                {plantedGardenItems.length} item
                                                terpasang di taman
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        className="seimba-garden__care-button"
                                        type="button"
                                        onClick={careGarden}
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
                                        Tahap {stage} · {stageNames[stage - 1]}
                                    </span>
                                </div>
                                <p className="seimba-garden__garden-caption">
                                    Tamanmu tumbuh subur dan tenang. Rawat kapan
                                    saja saat siap.
                                </p>
                                <div
                                    className="seimba-garden__planted-tags"
                                    aria-label="Item di taman"
                                >
                                    {gardenItems
                                        .filter((item) =>
                                            plantedGardenItems.includes(
                                                item.id,
                                            ),
                                        )
                                        .map((item) => (
                                            <span key={item.id}>
                                                {item.name}
                                            </span>
                                        ))}
                                </div>
                            </section>

                            <aside className="seimba-garden__side-column">
                                <section className="seimba-garden__points-card">
                                    <div>
                                        <h2>Garden Points</h2>
                                        <Sprout aria-hidden="true" />
                                    </div>
                                    <p>
                                        <strong>{gardenPoints}</strong>
                                        <span>Poin tersedia</span>
                                    </p>
                                    <small>
                                        Gunakan poin dari aktivitas positif
                                        untuk membuka koleksi tanaman atau
                                        merawat taman.
                                    </small>
                                </section>

                                <section className="seimba-garden__growth-card">
                                    <div className="seimba-garden__growth-heading">
                                        <h2>Perkembangan taman</h2>
                                        <span>{progress}%</span>
                                    </div>
                                    <div
                                        className="seimba-garden__progress-track"
                                        role="progressbar"
                                        aria-label="Perkembangan taman"
                                        aria-valuemin={0}
                                        aria-valuemax={target}
                                        aria-valuenow={Math.min(
                                            gardenGrowthPoints,
                                            target,
                                        )}
                                    >
                                        <i
                                            style={{
                                                width: `${progress}%`,
                                            }}
                                        />
                                    </div>
                                    <p>
                                        {stage === 4
                                            ? `${gardenGrowthPoints} / ${target} poin · Suaka Hijau tercapai`
                                            : `${gardenGrowthPoints} / ${target} poin menuju Tahap ${stage + 1}: ${stageNames[stage]}`}
                                    </p>
                                    <div className="seimba-garden__stages">
                                        {stageNames.map((name, index) => (
                                            <span
                                                className={
                                                    index + 1 <= stage
                                                        ? 'is-reached'
                                                        : undefined
                                                }
                                                key={name}
                                            >
                                                <i>
                                                    {index + 1 < stage ? (
                                                        <Check aria-hidden="true" />
                                                    ) : (
                                                        index + 1
                                                    )}
                                                </i>
                                                {name}
                                            </span>
                                        ))}
                                    </div>
                                </section>
                            </aside>
                        </div>

                        <div className="seimba-garden__bottom-grid">
                            <section className="seimba-garden__card seimba-garden__collection-card">
                                <div className="seimba-garden__section-heading">
                                    <div>
                                        <h2>Item koleksi taman</h2>
                                        <p>Tukar poin untuk menghias tamanmu</p>
                                    </div>
                                    <span>
                                        {plantedGardenItems.length} terpasang
                                    </span>
                                </div>
                                <div className="seimba-garden__collection-grid">
                                    {gardenItems.map((item) => {
                                        const Icon = item.icon;
                                        const isPlanted =
                                            plantedGardenItems.includes(
                                                item.id,
                                            );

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
                                                    <span>
                                                        {item.cost} Poin
                                                    </span>
                                                    {isPlanted ? (
                                                        <span className="seimba-garden__planted-badge">
                                                            <CircleCheck aria-hidden="true" />
                                                            Terpasang
                                                        </span>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                plantItem(item)
                                                            }
                                                            disabled={
                                                                gardenPoints <
                                                                item.cost
                                                            }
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

                            <section className="seimba-garden__rewards-card">
                                <div className="seimba-garden__section-heading">
                                    <div>
                                        <h2>Reward system</h2>
                                        <p>
                                            Poin tumbuh dari langkah kecil
                                            sehari-hari.
                                        </p>
                                    </div>
                                </div>
                                <ul>
                                    <li>
                                        <span>
                                            <CircleCheck aria-hidden="true" />
                                        </span>
                                        <p>
                                            <strong>Mood &amp; Energy</strong>
                                            Catat kondisi harianmu
                                        </p>
                                        <b>+10 Poin</b>
                                    </li>
                                    <li>
                                        <span>
                                            <Check aria-hidden="true" />
                                        </span>
                                        <p>
                                            <strong>Smart Task Planner</strong>
                                            Tuntaskan tugas prioritas
                                        </p>
                                        <b>+25 Poin</b>
                                    </li>
                                    <li>
                                        <span>
                                            <Droplets aria-hidden="true" />
                                        </span>
                                        <p>
                                            <strong>Rawat taman</strong>
                                            Gunakan poin untuk mendorong
                                            pertumbuhan
                                        </p>
                                        <b>-30 Poin</b>
                                    </li>
                                </ul>
                                <div className="seimba-garden__reward-links">
                                    <Link href="/mood-energy">
                                        Buat refleksi
                                    </Link>
                                    <Link href="/task-planner">
                                        Lihat tugas
                                    </Link>
                                </div>
                            </section>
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
