import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import SeimbaGardenScene, {
    type getGardenProgress,
} from '@/components/seimba-garden-scene';
import { useGardenWiltStatus } from '@/components/seimba-garden/use-garden-wilt-status';

type GardenProgress = ReturnType<typeof getGardenProgress>;

type Props = {
    gardenPoints: number;
    gardenGrowthPoints: number;
    gardenProgress: GardenProgress;
    plantedGardenItems: Parameters<typeof SeimbaGardenScene>[0]['plantedItems'];
    gardenIsWilted: boolean;
    gardenLastActivityAt: string | null;
};

export default function DashboardGardenCard({
    gardenPoints,
    gardenGrowthPoints,
    gardenProgress,
    plantedGardenItems,
    gardenIsWilted,
    gardenLastActivityAt,
}: Props) {
    const isWilted = useGardenWiltStatus(
        gardenIsWilted,
        gardenLastActivityAt,
        plantedGardenItems.length > 0,
    );
    const stageLabel =
        gardenProgress.stage === 4
            ? 'SUAKA HIJAU'
            : gardenProgress.stage === 3
              ? 'TAMAN RINDANG'
              : gardenProgress.stage === 2
                ? 'KEBUN MUDA'
                : 'TUNAS';

    return (
        <section
            className="seimba-dashboard__card seimba-dashboard__garden"
            id="seimba-garden"
        >
            <div className="seimba-dashboard__garden-banner">
                <SeimbaGardenScene
                    compact
                    growthPoints={gardenGrowthPoints}
                    plantedItems={plantedGardenItems}
                    isWilted={isWilted}
                />
                <span className={isWilted ? 'is-wilted' : undefined}>
                    {isWilted
                        ? 'TANAMAN LAYU'
                        : `TAHAP ${gardenProgress.stage} • ${stageLabel}`}
                </span>
            </div>
            <div className="seimba-dashboard__garden-heading">
                <div>
                    <small>TAMAN VIRTUAL</small>
                    <h2>SEIMBA Garden</h2>
                </div>
                <span>{gardenPoints} Poin</span>
            </div>
            <p>
                {isWilted
                    ? 'Tanaman layu setelah 12 jam tanpa poin baru. Dapatkan poin untuk memulihkan taman.'
                    : gardenProgress.stage === 4
                      ? 'Suaka Hijau tercapai'
                      : `${gardenGrowthPoints} / ${gardenProgress.target} poin menuju tahap selanjutnya`}
            </p>
            <div
                className="seimba-dashboard__progress"
                aria-label={`${gardenProgress.progress}% perkembangan taman`}
            >
                <i style={{ width: `${gardenProgress.progress}%` }} />
            </div>
            <small className="seimba-dashboard__garden-progress">
                {gardenProgress.progress}%
            </small>
            <Link href="/seimba-garden">
                Kunjungi SEIMBA Garden
                <ArrowRight aria-hidden="true" />
            </Link>
        </section>
    );
}
