import { Trophy } from 'lucide-react';

export type DashboardChallengeItem = {
    id: number;
    title: string;
    completedSessions: number;
    targetSessions: number;
    rewardPoints: number;
    durationMinutes?: number;
    status?: string;
};

export default function DashboardDetoxCard({
    challenges,
}: {
    challenges: DashboardChallengeItem[];
}) {
    const visibleChallenges = challenges.slice(0, 2);

    return (
        <section className="seimba-dashboard__card seimba-dashboard__challenges">
            <div className="seimba-dashboard__card-heading">
                <div>
                    <h2>Digital Detox Quest</h2>
                    <p>Tantangan kebiasaan digital</p>
                </div>
                <Trophy aria-hidden="true" />
            </div>
            {visibleChallenges.length > 0 ? (
                visibleChallenges.map((challenge) => {
                    const progress =
                        challenge.targetSessions > 0
                            ? Math.min(
                                  100,
                                  Math.round(
                                      (challenge.completedSessions /
                                          challenge.targetSessions) *
                                          100,
                                  ),
                              )
                            : 0;

                    return (
                        <article
                            className="seimba-dashboard__challenge"
                            key={challenge.id}
                        >
                            <div>
                                <strong>{challenge.title}</strong>
                                <span>
                                    {challenge.completedSessions} /{' '}
                                    {challenge.targetSessions} sesi
                                </span>
                            </div>
                            <div className="seimba-dashboard__progress">
                                <i style={{ width: `${progress}%` }} />
                            </div>
                            <p>
                                {challenge.durationMinutes
                                    ? `${challenge.durationMinutes} menit • `
                                    : ''}
                                +{challenge.rewardPoints} poin
                            </p>
                        </article>
                    );
                })
            ) : (
                <p>Belum ada tantangan aktif.</p>
            )}
        </section>
    );
}
