import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, Lightbulb } from 'lucide-react';
import { useMemo, useState } from 'react';
import '../../css/dashboard.css';
import '../../css/personal-insight.css';
import {
    chartX,
    createLinePath,
    screenTimeHours,
} from '@/components/personal-insight/insight-constants';
import InsightChartsGrid from '@/components/personal-insight/insight-charts-grid';
import InsightHabitsCard from '@/components/personal-insight/insight-habits-card';
import InsightRecentCheckinsCard from '@/components/personal-insight/insight-recent-checkins-card';
import InsightRecommendationsCard from '@/components/personal-insight/insight-recommendations-card';
import InsightStatsGrid from '@/components/personal-insight/insight-stats-grid';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import { useSeimbaDemoTasks } from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

export default function PersonalInsight() {
    const { reflections } = useSeimbaDemoTasks();
    const [assistantOpen, setAssistantOpen] = useState(false);

    const recentReflections = useMemo(
        () =>
            [...reflections]
                .sort((first, second) => second.timestamp - first.timestamp)
                .slice(0, 3),
        [reflections],
    );

    const linePath = createLinePath(screenTimeHours);
    const areaPath = `${linePath} L ${chartX[chartX.length - 1]} 150 L ${chartX[0]} 150 Z`;

    return (
        <>
            <Head title="Personal Insight Report" />
            <div className="seimba-dashboard personal-insight-page">
                <SeimbaSidebar
                    activePage="personal-insight"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />
                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header personal-insight__header">
                        <div>
                            <span>PERSONAL INSIGHT REPORT</span>
                            <h1>Laporan Perkembangan Kebiasaan</h1>
                            <p>
                                Ringkasan aktivitas, penyelesaian tugas, tren
                                screen time, dan rekomendasi perbaikan
                                pribadimu.
                            </p>
                        </div>
                        <div className="personal-insight__header-actions seimba-dashboard__header-actions">
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="personal-insight__content">
                        <InsightStatsGrid
                            totalCheckIns={7 + reflections.length}
                        />

                        <InsightChartsGrid
                            linePath={linePath}
                            areaPath={areaPath}
                        />

                        <div className="personal-insight__lower-grid">
                            <InsightHabitsCard />
                            <InsightRecentCheckinsCard
                                reflections={recentReflections}
                            />
                        </div>

                        <InsightRecommendationsCard />

                        <footer className="personal-insight__footer">
                            <span>
                                <Lightbulb aria-hidden="true" />
                                Laporan ini menggunakan data demo untuk
                                pratinjau perkembangan.
                            </span>
                            <Link href="/mood-energy">
                                Lanjutkan check-in
                                <ArrowUpRight aria-hidden="true" />
                            </Link>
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
