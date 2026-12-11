import { Head } from '@inertiajs/react';
import { Clock3, Smartphone } from 'lucide-react';
import { useMemo, useState } from 'react';
import '../../css/dashboard.css';
import '../../css/digital-detox.css';
import DetoxChallengeDetail from '@/components/digital-detox/detox-challenge-detail';
import DetoxChallengeList from '@/components/digital-detox/detox-challenge-list';
import { type ChallengeFilter } from '@/components/digital-detox/detox-constants';
import DetoxHistoryPanel from '@/components/digital-detox/detox-history-panel';
import DetoxSavedDialog from '@/components/digital-detox/detox-saved-dialog';
import DetoxStatsGrid from '@/components/digital-detox/detox-stats-grid';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import {
    useSeimbaDemoTasks,
    type DetoxChallenge,
} from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

export default function DigitalDetox() {
    const {
        gardenPoints,
        detoxChallenges,
        detoxHistory,
        detoxDailyStepsTarget,
        detoxScreenTimeLimit,
        updateDetoxChallengeTarget,
        completeDetoxChallenge,
    } = useSeimbaDemoTasks();

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [filter, setFilter] = useState<ChallengeFilter>('Semua');
    const [selectedId, setSelectedId] = useState(1);
    const [durationDraft, setDurationDraft] = useState(10);
    const [sessionsDraft, setSessionsDraft] = useState(3);
    const [targetSaved, setTargetSaved] = useState(false);
    const [notice, setNotice] = useState('');

    const completedCount = detoxChallenges.filter(
        (challenge) => challenge.completedSessions >= challenge.targetSessions,
    ).length;

    const selectedChallenge =
        detoxChallenges.find((challenge) => challenge.id === selectedId) ??
        detoxChallenges[0];

    const filteredChallenges = useMemo(
        () =>
            detoxChallenges.filter((challenge) => {
                const isComplete =
                    challenge.completedSessions >= challenge.targetSessions;

                return (
                    filter === 'Semua' ||
                    (filter === 'Selesai' && isComplete) ||
                    (filter === 'Aktif' && !isComplete)
                );
            }),
        [detoxChallenges, filter],
    );

    const selectChallenge = (challenge: DetoxChallenge) => {
        setSelectedId(challenge.id);
        setDurationDraft(challenge.durationMinutes);
        setSessionsDraft(challenge.targetSessions);
        setNotice('');
    };

    const saveTarget = () => {
        const duration = Math.min(180, Math.max(1, durationDraft || 1));
        const sessions = Math.min(10, Math.max(1, sessionsDraft || 1));

        setDurationDraft(duration);
        setSessionsDraft(sessions);
        updateDetoxChallengeTarget(selectedChallenge.id, duration, sessions);
        setTargetSaved(true);
        setNotice('');
    };

    const completeSession = () => {
        const result = completeDetoxChallenge(selectedChallenge.id);

        if (result.rewarded) {
            setNotice(
                `Tantangan selesai! +${selectedChallenge.rewardPoints} poin masuk ke Garden Points.`,
            );
        } else if (result.completed) {
            setNotice(
                'Target tantangan selesai. Hadiah tantangan ini sudah diterima sebelumnya.',
            );
        } else {
            setNotice('Sesi selesai. Satu langkah kecil menuju targetmu!');
        }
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
                            gardenPoints={gardenPoints}
                            completedCount={completedCount}
                            totalCount={detoxChallenges.length}
                        />

                        <div className="digital-detox__main-grid">
                            <DetoxChallengeList
                                challenges={filteredChallenges}
                                filter={filter}
                                selectedId={selectedChallenge.id}
                                onFilterChange={setFilter}
                                onSelectChallenge={selectChallenge}
                            />

                            <aside className="digital-detox__side-column">
                                <DetoxChallengeDetail
                                    challenge={selectedChallenge}
                                    durationDraft={durationDraft}
                                    sessionsDraft={sessionsDraft}
                                    notice={notice}
                                    onDurationChange={setDurationDraft}
                                    onSessionsChange={setSessionsDraft}
                                    onCompleteSession={completeSession}
                                    onSaveTarget={saveTarget}
                                />

                                <DetoxHistoryPanel items={detoxHistory} />
                            </aside>
                        </div>

                        <footer className="digital-detox__footer">
                            <span>
                                <Smartphone aria-hidden="true" />
                                Tantangan adalah demo; progres tersimpan selama
                                sesi ini.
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
                dailyStepsTarget={detoxDailyStepsTarget}
                screenTimeLimit={detoxScreenTimeLimit}
                onOpenChange={setTargetSaved}
            />

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
