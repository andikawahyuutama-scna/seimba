import { Sparkles } from 'lucide-react';
import type { InsightHabit } from './insight-types';

type Props = {
    habits: InsightHabit[];
};

export default function InsightHabitsCard({ habits }: Props) {
    return (
        <section className="personal-insight__card personal-insight__habits">
            <header className="personal-insight__card-heading">
                <h2>Perkembangan kebiasaan</h2>
                <span className="personal-insight__positive-label">
                    {habits.length > 0 ? 'Berdasarkan data' : 'Belum ada data'}
                </span>
            </header>
            {habits.length > 0 ? (
                <div className="personal-insight__habit-list">
                    {habits.map((habit) => (
                        <div
                            className="personal-insight__habit"
                            key={habit.title}
                        >
                            <div>
                                <strong>{habit.title}</strong>
                                <span>
                                    {habit.progress}% ({habit.change})
                                </span>
                            </div>
                            <i>
                                <b
                                    className={`is-${habit.color}`}
                                    style={{ width: `${habit.progress}%` }}
                                />
                            </i>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="personal-insight__empty">
                    <Sparkles aria-hidden="true" />
                    <p>
                        Belum ada kebiasaan yang bisa dihitung pada rentang ini.
                    </p>
                </div>
            )}
        </section>
    );
}
