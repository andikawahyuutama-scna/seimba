import type { DashboardMetric } from './dashboard-data';

export default function DashboardActivitySummary({
    metrics,
}: {
    metrics: DashboardMetric[];
}) {
    return (
        <section className="seimba-dashboard__summary" id="activity-summary">
            <div className="seimba-dashboard__section-title">
                <div>
                    <h2>Ringkasan aktivitas</h2>
                    <span>HARI INI</span>
                </div>
                <small>Diperbarui pukul 16.40 WIB</small>
            </div>
            <div className="seimba-dashboard__metric-grid">
                {metrics.map(({ title, value, note, progress, icon: Icon }) => (
                    <article className="seimba-dashboard__metric" key={title}>
                        <span>
                            <Icon aria-hidden="true" />
                        </span>
                        <strong>{value}</strong>
                        <small>{title}</small>
                        <div
                            className="seimba-dashboard__progress"
                            aria-label={`${progress}% tercapai`}
                        >
                            <i style={{ width: `${progress}%` }} />
                        </div>
                        <p>{note}</p>
                    </article>
                ))}
            </div>
        </section>
    );
}
