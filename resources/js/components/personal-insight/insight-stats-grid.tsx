import { BookOpen, CheckCircle2, Smartphone, Sprout } from 'lucide-react';
import {
    formatInsightChange,
    formatInsightMinutes,
    type InsightStats,
} from './insight-types';

type Props = {
    stats: InsightStats;
};

export default function InsightStatsGrid({ stats }: Props) {
    const screenTimeChange = stats.screenTime.changePercent;
    const screenTimeNote =
        screenTimeChange === null
            ? 'Belum ada pembanding'
            : `${formatInsightChange(screenTimeChange)} vs periode lalu`;
    const screenTimePositive =
        screenTimeChange !== null && screenTimeChange <= 0;

    return (
        <section
            className="personal-insight__stats"
            aria-label="Ringkasan perkembangan"
        >
            <article className="personal-insight__stat-card">
                <div>
                    <small>Penyelesaian tugas</small>
                    <CheckCircle2 aria-hidden="true" />
                </div>
                <p>
                    <strong>
                        {stats.tasks.completed} / {stats.tasks.total}
                    </strong>
                    <span>{stats.tasks.completionRate}% selesai</span>
                </p>
                <i>
                    <b style={{ width: `${stats.tasks.completionRate}%` }} />
                </i>
            </article>
            <article className="personal-insight__stat-card">
                <div>
                    <small>Rata-rata Screen Time</small>
                    <Smartphone aria-hidden="true" />
                </div>
                <p>
                    <strong>
                        {formatInsightMinutes(stats.screenTime.averageMinutes)}
                    </strong>
                    <span className={screenTimePositive ? 'is-positive' : ''}>
                        {screenTimeNote}
                    </span>
                </p>
            </article>
            <article className="personal-insight__stat-card">
                <div>
                    <small>Riwayat check-in</small>
                    <BookOpen aria-hidden="true" />
                </div>
                <p>
                    <strong>{stats.checkIns.totalInRange} kali</strong>
                    <span>
                        {stats.checkIns.dominantMood ?? 'Belum ada data'}
                    </span>
                </p>
            </article>
            <article className="personal-insight__stat-card">
                <div>
                    <small>Tantangan selesai</small>
                    <Sprout aria-hidden="true" />
                </div>
                <p>
                    <strong>{stats.challenges.completed} Quest</strong>
                    <span className="is-positive">
                        +{stats.points.earnedInRange} Poin
                    </span>
                </p>
            </article>
        </section>
    );
}
