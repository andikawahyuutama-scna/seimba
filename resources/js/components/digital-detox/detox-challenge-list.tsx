import { CircleCheck } from 'lucide-react';
import type { DetoxChallenge } from '@/components/seimba-demo-context';
import {
    challengeIcons,
    detoxFilters,
    type ChallengeFilter,
} from './detox-constants';

type Props = {
    challenges: DetoxChallenge[];
    filter: ChallengeFilter;
    selectedId: number;
    onFilterChange: (filter: ChallengeFilter) => void;
    onSelectChallenge: (challenge: DetoxChallenge) => void;
};

export default function DetoxChallengeList({
    challenges,
    filter,
    selectedId,
    onFilterChange,
    onSelectChallenge,
}: Props) {
    return (
        <section className="digital-detox__challenge-panel">
            <header className="digital-detox__panel-heading">
                <h2>Daftar tantangan</h2>
                <div
                    className="digital-detox__filters"
                    role="group"
                    aria-label="Filter tantangan"
                >
                    {detoxFilters.map((item) => (
                        <button
                            className={
                                filter === item ? 'is-active' : undefined
                            }
                            type="button"
                            aria-pressed={filter === item}
                            key={item}
                            onClick={() => onFilterChange(item)}
                        >
                            {item}
                        </button>
                    ))}
                </div>
            </header>

            <div className="digital-detox__challenge-list">
                {challenges.map((challenge) => {
                    const Icon = challengeIcons[challenge.icon];
                    const isComplete =
                        challenge.completedSessions >= challenge.targetSessions;
                    const progress = Math.min(
                        100,
                        (challenge.completedSessions /
                            challenge.targetSessions) *
                            100,
                    );

                    return (
                        <button
                            className={`digital-detox__challenge${selectedId === challenge.id ? ' is-selected' : ''}${isComplete ? ' is-complete' : ''}`}
                            type="button"
                            key={challenge.id}
                            aria-pressed={selectedId === challenge.id}
                            onClick={() => onSelectChallenge(challenge)}
                        >
                            <span className="digital-detox__challenge-icon">
                                {isComplete ? (
                                    <CircleCheck aria-hidden="true" />
                                ) : (
                                    <Icon aria-hidden="true" />
                                )}
                            </span>
                            <span className="digital-detox__challenge-body">
                                <span className="digital-detox__challenge-title">
                                    {challenge.title}
                                </span>
                                <span className="digital-detox__challenge-meta">
                                    {challenge.durationMinutes} menit · Target{' '}
                                    {challenge.targetSessions} sesi
                                </span>
                                <span
                                    className="digital-detox__challenge-progress"
                                    aria-label={`${challenge.completedSessions} dari ${challenge.targetSessions} sesi selesai`}
                                >
                                    <i style={{ width: `${progress}%` }} />
                                </span>
                            </span>
                            <span className="digital-detox__challenge-status">
                                {isComplete ? (
                                    <b className="is-complete">Selesai</b>
                                ) : (
                                    <>
                                        <b>+{challenge.rewardPoints} Poin</b>
                                        <small>
                                            {Math.min(
                                                challenge.completedSessions,
                                                challenge.targetSessions,
                                            )}
                                            /{challenge.targetSessions}
                                        </small>
                                    </>
                                )}
                            </span>
                        </button>
                    );
                })}
                {challenges.length === 0 && (
                    <p className="digital-detox__empty">
                        Belum ada tantangan pada filter ini.
                    </p>
                )}
            </div>
        </section>
    );
}
