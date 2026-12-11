import { Head, router, usePage } from '@inertiajs/react';
import { Circle, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/mood-energy.css';
import MoodEnergyChartCard, {
    type MoodEnergyChartData,
} from '@/components/mood-energy/mood-energy-chart-card';
import MoodEnergyCheckinForm from '@/components/mood-energy/mood-energy-checkin-form';
import MoodEnergyHistoryAside from '@/components/mood-energy/mood-energy-history-aside';
import MoodEnergyRecommendations from '@/components/mood-energy/mood-energy-recommendations';
import MoodEnergySavedDialog from '@/components/mood-energy/mood-energy-saved-dialog';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import type {
    DemoReflection,
    MoodName,
} from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

type MoodEnergyTask = {
    id: number;
    title: string;
    category: string | null;
    categoryKey: string | null;
    duration: string;
    done: boolean;
};

type MoodEnergyProps = {
    todayCheckIn: DemoReflection | null;
    reflections: DemoReflection[];
    chart: MoodEnergyChartData;
    tasks: MoodEnergyTask[];
    totalTasks: number;
    completedTasks: number;
};

function taskIcon(categoryKey: string | null) {
    if (categoryKey === 'exercise') {
        return 'walk' as const;
    }

    if (categoryKey === 'study') {
        return 'study' as const;
    }

    if (categoryKey === 'work') {
        return 'focus' as const;
    }

    return 'other' as const;
}

export default function MoodEnergy() {
    const {
        todayCheckIn,
        reflections,
        chart,
        tasks,
        totalTasks,
        completedTasks,
    } = usePage<MoodEnergyProps>().props;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [mood, setMood] = useState<MoodName>(
        (todayCheckIn?.mood as MoodName | undefined) ?? 'Tenang',
    );
    const [energy, setEnergy] = useState(todayCheckIn?.energy ?? 4);
    const [focus, setFocus] = useState(todayCheckIn?.focus ?? 4);
    const [note, setNote] = useState(todayCheckIn?.note ?? '');
    const [search, setSearch] = useState('');
    const [savedReflectionId, setSavedReflectionId] = useState<number | null>(
        null,
    );
    const [processing, setProcessing] = useState(false);

    const dateLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
    }).format(new Date());

    const firstError = Object.values(usePage().props.errors).find(
        Boolean,
    ) as string | undefined;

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

    const recommendationTasks = tasks.map((task) => ({
        id: task.id,
        title: task.title,
        category: task.category ?? 'Other',
        duration: task.duration,
        done: task.done,
        icon: taskIcon(task.categoryKey),
    }));

    const allTasksDone = totalTasks > 0 && completedTasks === totalTasks;

    const saveReflection = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProcessing(true);

        router.post(
            '/mood-energy',
            {
                mood_label: mood,
                energy_level: energy,
                focus_level: focus,
                notes: note.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const saved = (
                        page.props as { todayCheckIn?: DemoReflection | null }
                    ).todayCheckIn;

                    setSavedReflectionId(saved?.id ?? null);
                    setNote('');
                },
                onFinish: () => setProcessing(false),
            },
        );
    };

    const toggleTask = (id: number) => {
        router.patch(
            `/tasks/${id}/toggle`,
            {},
            { preserveScroll: true },
        );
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
                        {firstError && (
                            <p className="text-sm text-red-600" role="alert">
                                {firstError}
                            </p>
                        )}

                        <MoodEnergyChartCard chart={chart} />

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
                                busy={processing}
                            />

                            <MoodEnergyHistoryAside
                                reflections={filteredReflections}
                            />
                        </section>

                        <MoodEnergyRecommendations
                            mood={mood}
                            energy={energy}
                            focus={focus}
                            tasks={recommendationTasks}
                            allTasksDone={allTasksDone}
                            onToggleTask={toggleTask}
                        />

                        <footer className="mood-energy__footer">
                            <span>
                                <ShieldCheck aria-hidden="true" />
                                Data refleksi tersimpan di akunmu.
                            </span>
                            <span>
                                <Circle aria-hidden="true" />
                                {completedTasks}/{totalTasks} tugas selesai
                            </span>
                        </footer>
                    </div>
                </main>
            </div>

            <MoodEnergySavedDialog
                savedReflectionId={savedReflectionId}
                mood={mood}
                onClose={() => setSavedReflectionId(null)}
                onSelectReflection={() => undefined}
            />

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
