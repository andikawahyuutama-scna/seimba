import { Head, router, usePage } from '@inertiajs/react';
import {
    Clock3,
    ListTodo,
    ShieldCheck,
    Smartphone,
    Smile,
    Sprout,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import '../../css/dashboard.css';
import '../../css/seimba-garden.css';
import DashboardActivitySummary from '@/components/dashboard/dashboard-activity-summary';
import {
    weekDays,
    type DashboardHabit,
    type DashboardMetric,
} from '@/components/dashboard/dashboard-data';
import DashboardDetoxCard, {
    type DashboardChallengeItem,
} from '@/components/dashboard/dashboard-detox-card';
import DashboardGardenCard from '@/components/dashboard/dashboard-garden-card';
import DashboardHabitsCard from '@/components/dashboard/dashboard-habits-card';
import DashboardHeader from '@/components/dashboard/dashboard-header';
import DashboardMoodCard from '@/components/dashboard/dashboard-mood-card';
import DashboardRecommendation, {
    type DashboardRecommendationItem,
} from '@/components/dashboard/dashboard-recommendation';
import DashboardScreenTimeCard, {
    type DashboardScreenTime,
} from '@/components/dashboard/dashboard-screen-time-card';
import DashboardTaskNotice from '@/components/dashboard/dashboard-task-notice';
import DashboardTasksCard from '@/components/dashboard/dashboard-tasks-card';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaSidebar from '@/components/seimba-sidebar';

type DashboardTaskItem = {
    id: number;
    title: string;
    category?: string | null;
    duration: string;
    done: boolean;
};

type DashboardCheckIn = {
    mood: string;
    energy: number;
    focus: number;
    note?: string | null;
} | null;

type DashboardProps = {
    auth: {
        user: {
            name: string;
        } | null;
    };
    userName: string;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: DashboardTaskItem[];
    latestTasks: DashboardTaskItem[];
    todayCheckIn: DashboardCheckIn;
    screenTime: DashboardScreenTime;
    recommendations: DashboardRecommendationItem[];
    challenges: DashboardChallengeItem[];
    garden: {
        points: number;
        growthPoints: number;
        plantedItems: string[];
        isWilted: boolean;
        lastActivityAt: string | null;
        stage: number;
        target: number;
        progress: number;
    };
    habits: DashboardHabit[];
    activitySummary: {
        key: string;
        title: string;
        value: string;
        note: string;
        progress: number;
    }[];
};

const metricIcons: Record<string, LucideIcon> = {
    tasks: ListTodo,
    mood: Smile,
    detox: Smartphone,
    garden: Sprout,
};

const DASHBOARD_SYNC_INTERVAL_MS = 15000;

export default function Dashboard() {
    const {
        auth,
        userName,
        totalTasks,
        completedTasks,
        pendingTasks,
        latestTasks,
        todayCheckIn,
        screenTime,
        recommendations,
        challenges,
        garden,
        habits,
        activitySummary,
    } = usePage<DashboardProps>().props;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [taskNotificationOpen, setTaskNotificationOpen] = useState(true);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        const syncScreenTime = () => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['screenTime', 'dashboardData'],
                });
            }
        };

        const interval = window.setInterval(
            syncScreenTime,
            DASHBOARD_SYNC_INTERVAL_MS,
        );
        document.addEventListener('visibilitychange', syncScreenTime);

        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', syncScreenTime);
        };
    }, []);

    const gardenProgress = {
        stage: garden.stage,
        target: garden.target,
        progress: garden.progress,
    };
    const recommendation = recommendations[0] ?? null;

    const dashboardMetrics: DashboardMetric[] = activitySummary.map(
        (metric) => ({
            ...metric,
            icon: metricIcons[metric.key] ?? ListTodo,
        }),
    );

    const displayName = userName || auth.user?.name || 'Pengguna';

    const searchableItems = [
        {
            label: 'Dashboard',
            section: 'dashboard',
            keywords: 'beranda halaman utama',
        },
        {
            label: 'Mood & Energy check-in',
            section: 'mood-energy',
            keywords: 'mood energi fokus refleksi kondisi check in',
        },
        {
            label: 'Ringkasan screen time',
            section: 'digital-detox',
            keywords: 'digital detox quest layar penggunaan ponsel',
        },
        {
            label: 'Ringkasan aktivitas',
            section: 'activity-summary',
            keywords: dashboardMetrics.map((metric) => metric.title).join(' '),
        },
        {
            label: 'Rekomendasi personal',
            section: 'ai-assistant',
            keywords: 'rekomendasi personal langkah aktivitas',
        },
        {
            label: 'Daftar tugas',
            section: 'task-planner',
            keywords: 'smart task planner pekerjaan agenda',
        },
        ...latestTasks.map((task) => ({
            label: task.title,
            section: 'task-planner',
            keywords: `${task.category ?? ''} ${task.duration}`,
        })),
        {
            label: 'Digital Detox Quest',
            section: 'task-planner',
            keywords: 'tantangan poin digital detox',
        },
        {
            label: 'Statistik kebiasaan',
            section: 'personal-insight',
            keywords: habits.map((habit) => habit.title).join(' '),
        },
        ...habits.map((habit) => ({
            label: habit.title,
            section: 'personal-insight',
            keywords: 'kebiasaan sehat',
        })),
        {
            label: 'SEIMBA Garden',
            section: 'seimba-garden',
            keywords: 'taman virtual poin taman rindang suaka hijau',
        },
    ];

    const addTask = (title: string) => {
        setProcessing(true);
        router.post(
            '/tasks',
            { title, category: 'other', priority: 'medium' },
            {
                preserveScroll: true,
                onFinish: () => setProcessing(false),
            },
        );
    };

    const toggleTask = (id: number) => {
        setProcessing(true);
        router.patch(
            `/tasks/${id}/toggle`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setProcessing(false),
            },
        );
    };

    return (
        <>
            <Head title="Dashboard" />
            <div className="seimba-dashboard">
                <SeimbaSidebar
                    activePage="dashboard"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    {taskNotificationOpen && (
                        <DashboardTaskNotice
                            pendingTasks={pendingTasks}
                            onDismiss={() => setTaskNotificationOpen(false)}
                        />
                    )}

                    <DashboardHeader
                        userName={displayName}
                        searchableItems={searchableItems}
                    />

                    <div className="seimba-dashboard__content">
                        <DashboardRecommendation
                            recommendation={recommendation}
                        />

                        <div className="seimba-dashboard__top-grid">
                            <DashboardMoodCard todayCheckIn={todayCheckIn} />
                            <DashboardScreenTimeCard screenTime={screenTime} />
                        </div>

                        <DashboardActivitySummary metrics={dashboardMetrics} />

                        <div className="seimba-dashboard__columns">
                            <DashboardTasksCard
                                totalTasks={totalTasks}
                                completedTasks={completedTasks}
                                latestTasks={latestTasks}
                                onAddTask={addTask}
                                onToggleTask={toggleTask}
                                busy={processing}
                            />
                            <DashboardDetoxCard challenges={challenges} />
                        </div>

                        <div className="seimba-dashboard__columns seimba-dashboard__columns--bottom">
                            <DashboardHabitsCard
                                habits={habits}
                                weekDays={weekDays}
                            />
                            <DashboardGardenCard
                                gardenPoints={garden.points}
                                gardenGrowthPoints={garden.growthPoints}
                                gardenProgress={gardenProgress}
                                plantedGardenItems={garden.plantedItems}
                                gardenIsWilted={garden.isWilted}
                                gardenLastActivityAt={garden.lastActivityAt}
                            />
                        </div>

                        <footer className="seimba-dashboard__footer">
                            <span>
                                <ShieldCheck aria-hidden="true" />
                                Data tersimpan pada akunmu dan diperbarui dari
                                backend.
                            </span>
                            <span>
                                <Clock3 aria-hidden="true" />
                                Diperbarui otomatis saat dashboard dibuka
                            </span>
                        </footer>
                    </div>
                </main>
            </div>
            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
