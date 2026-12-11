import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import type { MoodName } from '@/components/seimba-demo-context';

type DistributionItem = {
    mood: MoodName;
    count: number;
};

type Props = {
    distribution: DistributionItem[];
    totalReflections: number;
};

export default function MoodHistoryDistributionCard({
    distribution,
    totalReflections,
}: Props) {
    return (
        <section className="mood-history__distribution">
            <div>
                <h2>Distribusi Mood</h2>
                <span>{totalReflections} catatan</span>
            </div>
            {distribution.map(({ mood, count }) => {
                const percent =
                    totalReflections > 0
                        ? Math.round((count / totalReflections) * 100)
                        : 0;

                return (
                    <div className="mood-history__mood-row" key={mood}>
                        <span>
                            {mood}
                            <strong>{percent}%</strong>
                        </span>
                        <i>
                            <b style={{ width: `${percent}%` }} />
                        </i>
                    </div>
                );
            })}
            <Link href="/mood-energy">
                Kembali ke Mood & Energy
                <ArrowRight aria-hidden="true" />
            </Link>
        </section>
    );
}
