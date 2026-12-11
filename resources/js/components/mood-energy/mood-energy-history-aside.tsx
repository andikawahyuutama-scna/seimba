import { Link } from '@inertiajs/react';

type ReflectionItem = {
    id: number | string;
    mood: string;
    energy: number;
    focus: number;
    note: string;
    dateLabel: string;
    timeLabel: string;
};

export default function MoodEnergyHistoryAside({
    reflections,
}: {
    reflections: ReflectionItem[];
}) {
    return (
        <aside className="mood-energy__history">
            <div className="mood-energy__section-heading">
                <h2>Riwayat refleksi</h2>
                <Link
                    href="/mood-energy/history"
                    className="mood-energy__history-link"
                >
                    Lihat semua
                </Link>
            </div>
            {reflections.length > 0 ? (
                <ul>
                    {reflections.slice(0, 3).map((reflection) => (
                        <li key={reflection.id}>
                            <div>
                                <span className="mood-energy__history-mood">
                                    {reflection.mood}
                                </span>
                                <span>E{reflection.energy}</span>
                                <span>F{reflection.focus}</span>
                                <time>
                                    {reflection.dateLabel},{' '}
                                    {reflection.timeLabel.split(' • ')[0]}
                                </time>
                            </div>
                            <p>{reflection.note}</p>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mood-energy__empty">
                    Tidak ada refleksi yang cocok dengan pencarianmu.
                </p>
            )}
        </aside>
    );
}
