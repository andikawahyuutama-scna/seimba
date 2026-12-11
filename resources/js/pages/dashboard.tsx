import { Head, usePage } from '@inertiajs/react';
import { Clock3, ShieldCheck, Smartphone, Sprout } from 'lucide-react';
import { useState } from 'react';
import '../../css/dashboard.css';
import '../../css/seimba-garden.css';
import DashboardActivitySummary from '@/components/dashboard/dashboard-activity-summary';
import {
    dashboardHabits,
    initialMetrics,
    weekDays,
} from '@/components/dashboard/dashboard-data';
import DashboardDetoxCard from '@/components/dashboard/dashboard-detox-card';
import DashboardGardenCard from '@/components/dashboard/dashboard-garden-card';
import DashboardHabitsCard from '@/components/dashboard/dashboard-habits-card';
import DashboardHeader from '@/components/dashboard/dashboard-header';
import DashboardMoodCard from '@/components/dashboard/dashboard-mood-card';
import DashboardRecommendation from '@/components/dashboard/dashboard-recommendation';
import DashboardScreenTimeCard from '@/components/dashboard/dashboard-screen-time-card';
import DashboardTaskNotice from '@/components/dashboard/dashboard-task-notice';
import DashboardTasksCard from '@/components/dashboard/dashboard-tasks-card';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import { useSeimbaDemoTasks } from '@/components/seimba-demo-context';
import { getGardenProgress } from '@/components/seimba-garden-scene';
import SeimbaSidebar from '@/components/seimba-sidebar';

export default function Dashboard() {
    const { auth } = usePage().props;
    const {
        tasks,
        completedTasks,
        todayCheckIn,
        addTask,
        toggleTask,
        gardenPoints,
        gardenGrowthPoints,
        plantedGardenItems,
        detoxChallenges,
    } = useSeimbaDemoTasks();

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [taskNotificationOpen, setTaskNotificationOpen] = useState(true);

    const latestTasks = [...tasks]
        .sort((first, second) => second.id - first.id)
        .slice(0, 3);
    const pendingTasks = tasks
        .filter((task) => !task.done)
        .sort((first, second) => second.id - first.id);

    const gardenProgress = getGardenProgress(gardenGrowthPoints);
    const detoxCompletedCount = detoxChallenges.filter(
        (challenge) => challenge.completedSessions >= challenge.targetSessions,
    ).length;

    const dashboardMetrics = initialMetrics.map((metric) =>
        metric.icon === Sprout
            ? {
                  ...metric,
                  title: `Tahap ${gardenProgress.stage} • SEIMBA Garden`,
                  value: `${gardenProgress.progress}%`,
                  note: `${gardenPoints} poin tersedia`,
                  progress: gardenProgress.progress,
              }
            : metric.icon === Smartphone
              ? {
                    ...metric,
                    value: `${detoxCompletedCount} / ${detoxChallenges.length}`,
                    note: `${gardenPoints} poin terkumpul`,
                    progress: Math.round(
                        (detoxCompletedCount / detoxChallenges.length) * 100,
                    ),
                }
              : metric,
    );

    const userName = auth.user?.name || 'Nadia Kusuma';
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
            keywords: initialMetrics.map((metric) => metric.title).join(' '),
        },
        {
            label: 'Rekomendasi personal',
            section: 'ai-assistant',
            keywords: 'jalan santai langkah olahraga sesi',
        },
        {
            label: 'Daftar tugas',
            section: 'task-planner',
            keywords: 'smart task planner pekerjaan agenda',
        },
        ...latestTasks.map((task) => ({
            label: task.title,
            section: 'task-planner',
            keywords: `${task.category} ${task.duration}`,
        })),
        {
            label: 'Digital Detox Quest',
            section: 'task-planner',
            keywords: 'take a short break focus session tantangan poin',
        },
        {
            label: 'Statistik kebiasaan',
            section: 'personal-insight',
            keywords: dashboardHabits.map((habit) => habit.title).join(' '),
        },
        ...dashboardHabits.map((habit) => ({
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
                        userName={userName}
                        searchableItems={searchableItems}
                    />

                    <div className="seimba-dashboard__content">
                        <DashboardRecommendation />

                        <div className="seimba-dashboard__top-grid">
                            <DashboardMoodCard todayCheckIn={todayCheckIn} />
                            <DashboardScreenTimeCard />
                        </div>

                        <DashboardActivitySummary metrics={dashboardMetrics} />

                        <div className="seimba-dashboard__columns">
                            <DashboardTasksCard
                                totalTasks={tasks.length}
                                completedTasks={completedTasks}
                                latestTasks={latestTasks}
                                onAddTask={addTask}
                                onToggleTask={toggleTask}
                            />
                            <DashboardDetoxCard />
                        </div>

                        <div className="seimba-dashboard__columns seimba-dashboard__columns--bottom">
                            <DashboardHabitsCard
                                habits={dashboardHabits}
                                weekDays={weekDays}
                            />
                            <DashboardGardenCard
                                gardenPoints={gardenPoints}
                                gardenGrowthPoints={gardenGrowthPoints}
                                gardenProgress={gardenProgress}
                                plantedGardenItems={plantedGardenItems}
                            />
                        </div>

                        <footer
                            className="seimba-dashboard__footer"
                            id="demo-note"
                        >
                            <span>
                                <ShieldCheck aria-hidden="true" />
                                Data ini hanya contoh dan belum tersimpan ke
                                backend.
                            </span>
                            <span>
                                <Clock3 aria-hidden="true" />
                                Terakhir diperbarui 16.40 WIB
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
