import { Head, router, usePage } from '@inertiajs/react';
import { Clock3, Smartphone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import '../../css/dashboard.css';
import '../../css/digital-detox.css';
import DetoxChallengeDetail from '@/components/digital-detox/detox-challenge-detail';
import DetoxChallengeList from '@/components/digital-detox/detox-challenge-list';
import { type ChallengeFilter } from '@/components/digital-detox/detox-constants';
import DetoxHistoryPanel from '@/components/digital-detox/detox-history-panel';
import DetoxSavedDialog from '@/components/digital-detox/detox-saved-dialog';
import DetoxStatsGrid from '@/components/digital-detox/detox-stats-grid';
import {
    type DetoxChallenge,
    type DetoxPageProps,
} from '@/components/digital-detox/detox-types';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

const MAX_DURATION = 180;
const MAX_SESSIONS = 10;

function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value || min));
}

function firstError(errors: Record<string, string>): string {
    return Object.values(errors)[0] ?? 'Terjadi kesalahan. Silakan coba lagi.';
}

export default function DigitalDetox() {
    const page = usePage<DetoxPageProps>();
    const {
        challenges,
        history,
        points,
        completedCount,
        totalCount,
        weeklyRewardPoints,
        streakDays,
        screenTimeLimitMinutes,
        dailyStepsTarget,
    } = page.props;
    const errors = (page.props.errors ?? {}) as Record<string, string>;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [filter, setFilter] = useState<ChallengeFilter>('Semua');
    const [selectedId, setSelectedId] = useState<number | null>(
        challenges[0]?.id ?? null,
    );
    const [durationDraft, setDurationDraft] = useState(
        challenges[0]?.durationMinutes ?? 10,
    );
    const [sessionsDraft, setSessionsDraft] = useState(
        challenges[0]?.targetSessions ?? 1,
    );
    const [targetSaved, setTargetSaved] = useState(false);
    const [notice, setNotice] = useState('');
    const [processing, setProcessing] = useState(false);

    const selectedChallenge: DetoxChallenge | null =
        challenges.find((challenge) => challenge.id === selectedId) ??
        challenges[0] ??
        null;

    const selectedDuration = selectedChallenge?.durationMinutes;
    const selectedTarget = selectedChallenge?.targetSessions;

    useEffect(() => {
        if (selectedDuration === undefined || selectedTarget === undefined) {
            return;
        }

        setDurationDraft(selectedDuration);
        setSessionsDraft(selectedTarget);
    }, [selectedDuration, selectedTarget]);

    const filteredChallenges = useMemo(
        () =>
            challenges.filter((challenge) => {
                const isComplete =
                    challenge.status === 'completed' ||
                    challenge.completedSessions >= challenge.targetSessions;
                const isFailed = challenge.status === 'failed';

                return (
                    filter === 'Semua' ||
                    (filter === 'Selesai' && isComplete) ||
                    (filter === 'Aktif' && !isComplete && !isFailed)
                );
            }),
        [challenges, filter],
    );

    const selectChallenge = (challenge: DetoxChallenge) => {
        setSelectedId(challenge.id);
        setNotice('');
    };

    const saveTarget = () => {
        if (selectedChallenge === null) {
            return;
        }

        const duration = clamp(durationDraft, 1, MAX_DURATION);
        const sessions = clamp(sessionsDraft, 1, MAX_SESSIONS);

        setDurationDraft(duration);
        setSessionsDraft(sessions);
        setProcessing(true);

        const options = {
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setTargetSaved(true);
                setNotice('Target tantangan berhasil disimpan.');
            },
            onError: (requestErrors: Record<string, string>) =>
                setNotice(firstError(requestErrors)),
            onFinish: () => setProcessing(false),
        };

        const payload = {
            duration_minutes: duration,
            target_sessions: sessions,
        };

        if (selectedChallenge.userChallengeId !== null) {
            router.patch(
                `/digital-detox/challenges/${selectedChallenge.userChallengeId}`,
                payload,
                options,
            );
        } else {
            router.post(
                `/digital-detox/challenges/${selectedChallenge.id}/start`,
                payload,
                options,
            );
        }
    };

    const completeSession = () => {
        if (selectedChallenge === null || processing) {
            return;
        }

        if (selectedChallenge.userChallengeId === null) {
            setProcessing(true);
            router.post(
                `/digital-detox/challenges/${selectedChallenge.id}/start`,
                {
                    duration_minutes: clamp(durationDraft, 1, MAX_DURATION),
                    target_sessions: clamp(sessionsDraft, 1, MAX_SESSIONS),
                },
                {
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: () =>
                        setNotice(
                            'Tantangan dimulai. Tekan tombol lagi setelah menyelesaikan satu sesi.',
                        ),
                    onError: (requestErrors: Record<string, string>) =>
                        setNotice(firstError(requestErrors)),
                    onFinish: () => setProcessing(false),
                },
            );

            return;
        }

        const willComplete =
            selectedChallenge.completedSessions + 1 >=
            selectedChallenge.targetSessions;

        setProcessing(true);
        router.post(
            `/digital-detox/challenges/${selectedChallenge.userChallengeId}/progress`,
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setNotice(
                        willComplete
                            ? `Tantangan selesai! +${selectedChallenge.rewardPoints} poin masuk ke Garden Points.`
                            : 'Sesi selesai. Satu langkah kecil menuju targetmu!',
                    );
                },
                onError: (requestErrors: Record<string, string>) =>
                    setNotice(firstError(requestErrors)),
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <>
            <Head title="Digital Detox Quest" />
            <div className="seimba-dashboard digital-detox-page">
                <SeimbaSidebar
                    activePage="digital-detox"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />
                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header digital-detox__header">
                        <div>
                            <span>DIGITAL DETOX QUEST</span>
                            <h1>Tantangan Kebiasaan Digital</h1>
                            <p>
                                Bangun jeda layar yang lebih terarah, sesuaikan
                                target harianmu, dan kumpulkan poin hadiah.
                            </p>
                        </div>
                        <div className="digital-detox__header-actions seimba-dashboard__header-actions">
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="digital-detox__content">
                        <DetoxStatsGrid
                            gardenPoints={points}
                            completedCount={completedCount}
                            totalCount={totalCount}
                            weeklyPoints={weeklyRewardPoints}
                            streakDays={streakDays}
                        />

                        <div className="digital-detox__main-grid">
                            <DetoxChallengeList
                                challenges={filteredChallenges}
                                filter={filter}
                                selectedId={selectedChallenge?.id ?? 0}
                                onFilterChange={setFilter}
                                onSelectChallenge={selectChallenge}
                            />

                            <aside className="digital-detox__side-column">
                                {selectedChallenge !== null ? (
                                    <DetoxChallengeDetail
                                        challenge={selectedChallenge}
                                        durationDraft={durationDraft}
                                        sessionsDraft={sessionsDraft}
                                        notice={
                                            errors.progress ??
                                            errors.challenge ??
                                            notice
                                        }
                                        busy={processing}
                                        onDurationChange={setDurationDraft}
                                        onSessionsChange={setSessionsDraft}
                                        onCompleteSession={completeSession}
                                        onSaveTarget={saveTarget}
                                    />
                                ) : (
                                    <section className="digital-detox__detail-panel">
                                        <p className="digital-detox__empty">
                                            Belum ada tantangan aktif. Silakan
                                            kembali lagi nanti.
                                        </p>
                                    </section>
                                )}

                                <DetoxHistoryPanel items={history} />
                            </aside>
                        </div>

                        <footer className="digital-detox__footer">
                            <span>
                                <Smartphone aria-hidden="true" />
                                Progres tantangan tersimpan pada akunmu.
                            </span>
                            <span>
                                <Clock3 aria-hidden="true" />
                                Jeda kecil bantu jaga fokus.
                            </span>
                        </footer>
                    </div>
                </main>
            </div>

            <DetoxSavedDialog
                open={targetSaved}
                dailyStepsTarget={dailyStepsTarget}
                screenTimeLimit={screenTimeLimitMinutes}
                onOpenChange={setTargetSaved}
            />

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
