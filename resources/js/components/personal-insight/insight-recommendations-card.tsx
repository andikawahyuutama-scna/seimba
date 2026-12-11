import { recommendations } from './insight-constants';

export default function InsightRecommendationsCard() {
    return (
        <section className="personal-insight__card personal-insight__recommendations">
            <header className="personal-insight__card-heading">
                <h2>Rekomendasi perbaikan</h2>
                <span>SARAN PERSONAL</span>
            </header>
            <div className="personal-insight__recommendation-list">
                {recommendations.map((recommendation) => {
                    const Icon = recommendation.icon;

                    return (
                        <article key={recommendation.title}>
                            <h3>
                                <Icon aria-hidden="true" />
                                {recommendation.title}
                            </h3>
                            <p>{recommendation.description}</p>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
