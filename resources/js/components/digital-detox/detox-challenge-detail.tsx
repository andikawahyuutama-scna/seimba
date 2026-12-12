import { Activity, CircleCheck } from 'lucide-react';
import type { DetoxChallenge } from './detox-types';
import { challengeIcons } from './detox-constants';

type Props = {
    challenge: DetoxChallenge;
    durationDraft: number;
    sessionsDraft: number;
    notice: string;
    busy: boolean;
    onDurationChange: (value: number) => void;
    onSessionsChange: (value: number) => void;
    onCompleteSession: () => void;
    onSaveTarget: () => void;
};

export default function DetoxChallengeDetail({
    challenge,
    durationDraft,
    sessionsDraft,
    notice,
    busy,
    onDurationChange,
    onSessionsChange,
    onCompleteSession,
    onSaveTarget,
}: Props) {
    const SelectedIcon = challengeIcons[challenge.icon];
    const isFailed = challenge.status === 'failed';
    const isCompleted =
        challenge.status === 'completed' ||
        challenge.completedSessions >= challenge.targetSessions;
    const notStarted = !challenge.started;
    const primaryLabel = isFailed
        ? 'Tantangan Gagal'
        : isCompleted
          ? 'Tantangan Selesai'
          : notStarted
            ? 'Mulai Tantangan'
            : 'Selesaikan Tantangan';
    const progressPercent = Math.min(
        100,
        (challenge.completedSessions / challenge.targetSessions) * 100,
    );

    return (
        <section className="digital-detox__detail-panel">
            <div className="digital-detox__detail-title">
                <span>
                    <SelectedIcon aria-hidden="true" />
                </span>
                <div>
                    <small>DETAIL TANTANGAN</small>
                    <h2>{challenge.title}</h2>
                </div>
                <b>+{challenge.rewardPoints} Poin</b>
            </div>

            <p className="digital-detox__description">
                {challenge.description}
            </p>

            <div className="digital-detox__detail-progress">
                <div>
                    <strong>Progres saat ini</strong>
                    <span>
                        {Math.min(
                            challenge.completedSessions,
                            challenge.targetSessions,
                        )}{' '}
                        / {challenge.targetSessions} sesi
                    </span>
                </div>
                <div className="digital-detox__progress">
                    <i style={{ width: `${progressPercent}%` }} />
                </div>
            </div>

            <div className="digital-detox__target-form">
                <h3>
                    <Activity aria-hidden="true" />
                    Sesuaikan durasi & target
                </h3>
                <div>
                    <label>
                        Durasi (menit)
                        <input
                            type="number"
                            min={1}
                            max={180}
                            value={durationDraft}
                            disabled={busy || isCompleted || isFailed}
                            onChange={(event) =>
                                onDurationChange(Number(event.target.value))
                            }
                        />
                    </label>
                    <label>
                        Target (sesi/hari)
                        <input
                            type="number"
                            min={1}
                            max={10}
                            value={sessionsDraft}
                            disabled={busy || isCompleted || isFailed}
                            onChange={(event) =>
                                onSessionsChange(Number(event.target.value))
                            }
                        />
                    </label>
                </div>

                <button
                    className="digital-detox__complete-button"
                    type="button"
                    disabled={isCompleted || isFailed || busy}
                    onClick={onCompleteSession}
                >
                    <CircleCheck aria-hidden="true" />
                    {busy ? 'Memproses...' : primaryLabel}
                </button>

                <button
                    className="digital-detox__save-button"
                    type="button"
                    disabled={busy || isCompleted || isFailed}
                    onClick={onSaveTarget}
                >
                    Simpan Target
                </button>

                <p
                    className="digital-detox__notice"
                    role="status"
                    aria-live="polite"
                >
                    {notice}
                </p>
            </div>
        </section>
    );
}
