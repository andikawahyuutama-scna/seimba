import type { DashboardHabit } from './dashboard-data';

type Props = {
    habits: DashboardHabit[];
    weekDays: string[];
};

export default function DashboardHabitsCard({ habits, weekDays }: Props) {
    const percent = habits.length
        ? Math.round(
              (habits.reduce((total, habit) => total + habit.days, 0) /
                  (habits.length * 7)) *
                  100,
          )
        : 0;

    return (
        <section
            className="seimba-dashboard__card seimba-dashboard__habits"
            id="personal-insight"
        >
            <div className="seimba-dashboard__card-heading">
                <div>
                    <h2>Statistik kebiasaan</h2>
                    <p>Konsistensi 7 hari terakhir (Sen–Min)</p>
                </div>
                <strong>{percent}%</strong>
            </div>
            {habits.map((habit) => (
                <div className="seimba-dashboard__habit" key={habit.title}>
                    <div>
                        <strong>{habit.title}</strong>
                        <small>{habit.days}/7 hari tercapai</small>
                    </div>
                    <div
                        className="seimba-dashboard__week"
                        aria-label={`${habit.days} dari 7 hari tercapai`}
                    >
                        {weekDays.map((day, index) => (
                            <span
                                className={
                                    index < habit.days ? 'is-done' : undefined
                                }
                                key={`${habit.title}-${index}`}
                            >
                                {day}
                            </span>
                        ))}
                    </div>
                </div>
            ))}
        </section>
    );
}
