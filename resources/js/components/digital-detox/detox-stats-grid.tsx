import { CircleCheck, Flame, Trophy } from 'lucide-react';

type Props = {
    gardenPoints: number;
    completedCount: number;
    totalCount: number;
    weeklyPoints: number;
    streakDays: number;
};

export default function DetoxStatsGrid({
    gardenPoints,
    completedCount,
    totalCount,
    weeklyPoints,
    streakDays,
}: Props) {
    const completionPercent =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return (
        <section
            className="digital-detox__stats"
            aria-label="Ringkasan tantangan"
        >
            <article className="digital-detox__stat-card">
                <span className="digital-detox__stat-icon is-green">
                    <Trophy aria-hidden="true" />
                </span>
                <div>
                    <small>Total Reward Points</small>
                    <p>
                        <strong>{gardenPoints} Poin</strong>
                        <span>+{weeklyPoints} minggu ini</span>
                    </p>
                </div>
            </article>

            <article className="digital-detox__stat-card">
                <span className="digital-detox__stat-icon is-sand">
                    <CircleCheck aria-hidden="true" />
                </span>
                <div>
                    <div className="digital-detox__stat-label">
                        <small>Tantangan Selesai</small>
                        <b>
                            {completedCount} / {totalCount}
                        </b>
                    </div>
                    <div
                        className="digital-detox__progress"
                        aria-label={`${completionPercent}% tantangan selesai`}
                    >
                        <i style={{ width: `${completionPercent}%` }} />
                    </div>
                </div>
            </article>

            <article className="digital-detox__stat-card">
                <span className="digital-detox__stat-icon is-green">
                    <Flame aria-hidden="true" />
                </span>
                <div>
                    <small>Streak Detox Aktif</small>
                    <p>
                        <strong>{streakDays} Hari</strong>
                        <span>Konsistensi {completionPercent}%</span>
                    </p>
                </div>
            </article>
        </section>
    );
}
