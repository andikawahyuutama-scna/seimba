import { Link } from '@inertiajs/react';
import { BookOpen } from 'lucide-react';
import type { MoodName } from '@/components/seimba-demo-context';

export type RecentReflectionItem = {
    id: number | string;
    mood: MoodName;
    energy: number;
    focus: number;
    note: string;
    dateLabel: string;
    timeLabel: string;
};

export default function InsightRecentCheckinsCard({
    reflections,
}: {
    reflections: RecentReflectionItem[];
}) {
    return (
        <section className="personal-insight__card personal-insight__checkins">
            <header className="personal-insight__card-heading">
                <h2>Riwayat check-in</h2>
                <Link href="/mood-energy/history">Lihat semua</Link>
            </header>
            {reflections.length > 0 ? (
                <ul>
                    {reflections.map((reflection) => {
                        const score = Math.round(
                            ((reflection.energy + reflection.focus) / 10) * 10,
                        );
                        const scoreLabel =
                            reflection.mood === 'Lelah'
                                ? 'Butuh jeda'
                                : reflection.mood === 'Tegang'
                                  ? 'Kelola stres'
                                  : reflection.mood;

                        return (
                            <li key={reflection.id}>
                                <p>
                                    <strong>
                                        {reflection.dateLabel},{' '}
                                        {reflection.timeLabel
                                            .split(' • ')[0]
                                            .replace('.', ':')}
                                    </strong>
                                    <span>{reflection.note}</span>
                                </p>
                                <b>
                                    {scoreLabel} · {score}/10
                                </b>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <div className="personal-insight__empty">
                    <BookOpen aria-hidden="true" />
                    <p>
                        Belum ada check-in. Buat refleksi pertamamu untuk
                        melihat perkembangannya di sini.
                    </p>
                    <Link href="/mood-energy">Mulai check-in</Link>
                </div>
            )}
        </section>
    );
}
