import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    BookOpen,
    Lightbulb,
    Loader2,
    ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import '../../css/dashboard.css';
import '../../css/personal-insight.css';
import InsightChartsGrid from '@/components/personal-insight/insight-charts-grid';
import InsightHabitsCard from '@/components/personal-insight/insight-habits-card';
import InsightRecentCheckinsCard from '@/components/personal-insight/insight-recent-checkins-card';
import InsightRecommendationsCard from '@/components/personal-insight/insight-recommendations-card';
import InsightStatsGrid from '@/components/personal-insight/insight-stats-grid';
import {
    insightRangeOptions,
    type PersonalInsightPageProps,
} from '@/components/personal-insight/insight-types';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

function toDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export default function PersonalInsight() {
    const page = usePage<PersonalInsightPageProps>();
    const {
        range,
        stats,
        screenTime,
        productivity,
        habits,
        reflections,
        recommendations,
        consent,
        empty,
    } = page.props;
    const [assistantOpen, setAssistantOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [rangeError, setRangeError] = useState<string | null>(null);

    const hasAiConsent = consent.some((entry) => entry.allowed);
    const errorMessage =
        rangeError ??
        page.props.errors.start_date ??
        page.props.errors.end_date ??
        null;

    const changeRange = (days: number) => {
        if (loading || days === range.days) {
            return;
        }

        const end = new Date(`${range.endDate}T00:00:00`);
        const start = new Date(end);
        start.setDate(end.getDate() - (days - 1));

        router.get(
            '/personal-insight',
            {
                start_date: toDateString(start),
                end_date: toDateString(end),
            },
            {
                preserveState: true,
                preserveScroll: true,
                onStart: () => {
                    setLoading(true);
                    setRangeError(null);
                },
                onFinish: () => setLoading(false),
                onError: (errors) => {
                    setRangeError(
                        Object.values(errors)[0] ??
                            'Rentang tanggal tidak dapat dimuat.',
                    );
                },
            },
        );
    };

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
                        <div className="personal-insight__range">
                            <div>
                                <strong>Rentang laporan</strong>
                                <span>{range.label}</span>
                            </div>
                            <div
                                className="personal-insight__range-options"
                                role="group"
                                aria-label="Pilih rentang laporan"
                            >
                                {insightRangeOptions.map((days) => (
                                    <button
                                        key={days}
                                        type="button"
                                        className={
                                            range.days === days
                                                ? 'is-active'
                                                : undefined
                                        }
                                        disabled={loading}
                                        aria-pressed={range.days === days}
                                        onClick={() => changeRange(days)}
                                    >
                                        {days} hari
                                    </button>
                                ))}
                            </div>
                        </div>

                        {loading && (
                            <div
                                className="personal-insight__status"
                                role="status"
                                aria-live="polite"
                            >
                                <Loader2
                                    className="personal-insight__spin"
                                    aria-hidden="true"
                                />
                                Memuat insight...
                            </div>
                        )}

                        {errorMessage !== null && (
                            <div
                                className="personal-insight__error"
                                role="alert"
                            >
                                {errorMessage}
                            </div>
                        )}

                        {!empty.hasAnyData && (
                            <div className="personal-insight__notice">
                                <BookOpen aria-hidden="true" />
                                <div>
                                    <strong>
                                        Belum ada data yang bisa dihitung
                                    </strong>
                                    <p>
                                        {empty.message ??
                                            'Mulai catat aktivitas untuk melihat insight.'}
                                    </p>
                                </div>
                                <div className="personal-insight__notice-actions">
                                    <Link href="/mood-energy">Check-in</Link>
                                    <Link href="/screen-time">
                                        Catat screen time
                                    </Link>
                                </div>
                            </div>
                        )}

                        <InsightStatsGrid stats={stats} />

                        <InsightChartsGrid
                            screenTime={screenTime}
                            productivity={productivity}
                        />

                        <div className="personal-insight__lower-grid">
                            <InsightHabitsCard habits={habits} />
                            <InsightRecentCheckinsCard
                                reflections={reflections}
                            />
                        </div>

                        <InsightRecommendationsCard
                            recommendations={recommendations}
                        />

                        {!hasAiConsent && (
                            <div className="personal-insight__consent">
                                <ShieldAlert aria-hidden="true" />
                                <p>
                                    Seimba AI belum diizinkan memakai datamu,
                                    jadi insight ini belum bisa dijelaskan
                                    secara personal oleh AI.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setAssistantOpen(true)}
                                >
                                    Atur izin AI
                                </button>
                            </div>
                        )}

                        <footer className="personal-insight__footer">
                            <span>
                                <Lightbulb aria-hidden="true" />
                                Data dihitung dari aktivitasmu pada rentang{' '}
                                {range.label}.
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
