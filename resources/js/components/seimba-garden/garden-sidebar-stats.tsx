import { Check, Sprout } from 'lucide-react';
import { stageNames } from './garden-constants';

type Props = {
    gardenPoints: number;
    gardenGrowthPoints: number;
    stage: number;
    target: number;
    progress: number;
};

export default function GardenSidebarStats({
    gardenPoints,
    gardenGrowthPoints,
    stage,
    target,
    progress,
}: Props) {
    return (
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
                    Gunakan poin dari aktivitas positif untuk membuka koleksi
                    tanaman atau merawat taman.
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
                    aria-valuenow={Math.min(gardenGrowthPoints, target)}
                >
                    <i style={{ width: `${progress}%` }} />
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
                                index + 1 <= stage ? 'is-reached' : undefined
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
    );
}
