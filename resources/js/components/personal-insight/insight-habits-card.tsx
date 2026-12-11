import { habitProgress } from './insight-constants';

export default function InsightHabitsCard() {
    return (
        <section className="personal-insight__card personal-insight__habits">
            <header className="personal-insight__card-heading">
                <h2>Perkembangan kebiasaan</h2>
                <span className="personal-insight__positive-label">
                    Tren positif
                </span>
            </header>
            <div className="personal-insight__habit-list">
                {habitProgress.map((habit) => (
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
        </section>
    );
}