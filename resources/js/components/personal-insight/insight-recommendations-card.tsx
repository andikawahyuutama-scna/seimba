import { Coffee, Moon, Sparkles, Sun, type LucideIcon } from 'lucide-react';
import type { InsightRecommendation } from './insight-types';

type Props = {
    recommendations: InsightRecommendation[];
};

const recommendationIcons: Record<string, LucideIcon> = {
    screen_time: Moon,
    rest: Coffee,
    focus: Coffee,
    check_in: Sun,
    positive_habit: Sun,
    task_priority: Sparkles,
};

export default function InsightRecommendationsCard({
    recommendations,
}: Props) {
    return (
        <section className="personal-insight__card personal-insight__recommendations">
            <header className="personal-insight__card-heading">
                <h2>Rekomendasi perbaikan</h2>
                <span>SARAN PERSONAL</span>
            </header>
            {recommendations.length > 0 ? (
                <div className="personal-insight__recommendation-list">
                    {recommendations.map((recommendation) => {
                        const Icon =
                            recommendationIcons[recommendation.type ?? ''] ??
                            Sparkles;

                        return (
                            <article key={recommendation.id}>
                                <h3>
                                    <Icon aria-hidden="true" />
                                    {recommendation.title}
                                </h3>
                                <p>{recommendation.message}</p>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="personal-insight__empty">
                    <Sparkles aria-hidden="true" />
                    <p>
                        Belum ada rekomendasi untuk rentang ini. Lakukan
                        check-in atau catat aktivitas agar saran bisa disusun.
                    </p>
                </div>
            )}
        </section>
    );
}
