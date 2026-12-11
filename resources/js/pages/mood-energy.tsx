import { Head } from '@inertiajs/react';
import { Circle, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/mood-energy.css';
import MoodEnergyChartCard from '@/components/mood-energy/mood-energy-chart-card';
import MoodEnergyCheckinForm from '@/components/mood-energy/mood-energy-checkin-form';
import MoodEnergyHistoryAside from '@/components/mood-energy/mood-energy-history-aside';
import MoodEnergyRecommendations from '@/components/mood-energy/mood-energy-recommendations';
import MoodEnergySavedDialog from '@/components/mood-energy/mood-energy-saved-dialog';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import {
    useSeimbaDemoTasks,
    type MoodName,
} from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

export default function MoodEnergy() {
    const {
        tasks,
        toggleTask,
        completedTasks,
        allTasksDone,
        reflections,
        addReflection,
        setSelectedReflectionId,
    } = useSeimbaDemoTasks();

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [mood, setMood] = useState<MoodName>('Tenang');
    const [energy, setEnergy] = useState(4);
    const [focus, setFocus] = useState(4);
    const [note, setNote] = useState('');
    const [search, setSearch] = useState('');
    const [savedReflectionId, setSavedReflectionId] = useState<number | null>(
        null,
    );

    const dateLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
    }).format(new Date());

    const filteredReflections = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) {
            return reflections;
        }

        return reflections.filter((reflection) =>
            `${reflection.mood} ${reflection.note} ${reflection.timeLabel}`
                .toLowerCase()
                .includes(query),
        );
    }, [reflections, search]);

    const saveReflection = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const reflectionId = addReflection({
            mood,
            energy,
            focus,
            note: note.trim() || 'Refleksi harian tersimpan.',
        });

        setSavedReflectionId(reflectionId);
        setNote('');
    };

    return (
        <>
            <Head title="Mood & Energy" />
            <div className="seimba-dashboard mood-energy-page">
                <SeimbaSidebar
                    activePage="mood-energy"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main mood-energy-page__main">
                    <header className="seimba-dashboard__header mood-energy-page__header">
                        <div>
                            <span>MOOD & ENERGY</span>
                            <h1>Refleksi Harian</h1>
                        </div>
                        <div className="seimba-dashboard__header-actions">
                            <label className="seimba-dashboard__search">
                                <Search aria-hidden="true" />
                                <input
                                    aria-label="Cari refleksi"
                                    placeholder="Cari refleksi..."
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                />
                            </label>
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="mood-energy-page__content">
                        <MoodEnergyChartCard />

                        <section className="mood-energy__reflection-card">
                            <MoodEnergyCheckinForm
                                dateLabel={dateLabel}
                                mood={mood}
                                energy={energy}
                                focus={focus}
                                note={note}
                                onMoodChange={setMood}
                                onEnergyChange={setEnergy}
                                onFocusChange={setFocus}
                                onNoteChange={setNote}
                                onSubmit={saveReflection}
                            />

                            <MoodEnergyHistoryAside
                                reflections={filteredReflections}
                            />
                        </section>

                        <MoodEnergyRecommendations
                            mood={mood}
                            energy={energy}
                            focus={focus}
                            tasks={tasks}
                            allTasksDone={allTasksDone}
                            onToggleTask={toggleTask}
                        />

                        <footer className="mood-energy__footer">
                            <span>
                                <ShieldCheck aria-hidden="true" />
                                Data refleksi ini masih contoh dan belum
                                tersimpan ke backend.
                            </span>
                            <span>
                                <Circle aria-hidden="true" />
                                {completedTasks}/{tasks.length} tugas selesai
                            </span>
                        </footer>
                    </div>
                </main>
            </div>

            <MoodEnergySavedDialog
                savedReflectionId={savedReflectionId}
                mood={mood}
                onClose={() => setSavedReflectionId(null)}
                onSelectReflection={setSelectedReflectionId}
            />

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
