import type { ReflectionHistoryItem } from './mood-history-entry-list';

export default function MoodHistoryDetailCard({
    reflection,
}: {
    reflection: ReflectionHistoryItem;
}) {
    return (
        <section className="mood-history__detail-card">
            <div className="mood-history__detail-heading">
                <div>
                    <h2>Detail Catatan</h2>
                    <span>{reflection.mood}</span>
                </div>
            </div>
            <strong>{reflection.dateLabel}</strong>
            <small>{reflection.timeLabel}</small>
            <div className="mood-history__levels">
                <span>
                    <small>Tingkat Energi</small>
                    <strong>{reflection.energy}/5</strong>
                </span>
                <span>
                    <small>Tingkat Fokus</small>
                    <strong>{reflection.focus}/5</strong>
                </span>
            </div>
            <h3>Refleksi</h3>
            <p>{reflection.note}</p>
            <div className="mood-history__tags">
                <span>Jeda Sejenak</span>
                <span>Tanpa Ponsel</span>
                <span>+10 Garden Poin</span>
            </div>
        </section>
    );
}
