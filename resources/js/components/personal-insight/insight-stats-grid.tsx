import { BookOpen, CheckCircle2, Smartphone, Sprout } from 'lucide-react';

type Props = {
    totalCheckIns: number;
};

export default function InsightStatsGrid({ totalCheckIns }: Props) {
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
                    <strong>28 / 32</strong>
                    <span>88% selesai</span>
                </p>
                <i>
                    <b style={{ width: '88%' }} />
                </i>
            </article>
            <article className="personal-insight__stat-card">
                <div>
                    <small>Rata-rata Screen Time</small>
                    <Smartphone aria-hidden="true" />
                </div>
                <p>
                    <strong>4j 15m</strong>
                    <span className="is-positive">-18% vs lalu</span>
                </p>
            </article>
            <article className="personal-insight__stat-card">
                <div>
                    <small>Riwayat check-in</small>
                    <BookOpen aria-hidden="true" />
                </div>
                <p>
                    <strong>{totalCheckIns} kali</strong>
                    <span>Mood Baik</span>
                </p>
            </article>
            <article className="personal-insight__stat-card">
                <div>
                    <small>Tantangan selesai</small>
                    <Sprout aria-hidden="true" />
                </div>
                <p>
                    <strong>9 Quest</strong>
                    <span className="is-positive">+290 Poin</span>
                </p>
            </article>
        </section>
    );
}
