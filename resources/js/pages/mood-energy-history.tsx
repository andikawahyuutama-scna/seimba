import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import '../../css/dashboard.css';
import '../../css/mood-energy.css';
import '../../css/mood-energy-history.css';
import {
    formatOneDecimal,
    moods,
} from '@/components/mood-energy-history/mood-history-constants';
import MoodHistoryDetailCard from '@/components/mood-energy-history/mood-history-detail-card';
import MoodHistoryDistributionCard from '@/components/mood-energy-history/mood-history-distribution-card';
import MoodHistoryEntryList from '@/components/mood-energy-history/mood-history-entry-list';
import MoodHistoryFilterBar from '@/components/mood-energy-history/mood-history-filter-bar';
import MoodHistorySummaryGrid from '@/components/mood-energy-history/mood-history-summary-grid';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import type {
    DemoReflection,
    MoodName,
} from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

type MoodHistoryProps = {
    reflections: DemoReflection[];
};

export default function MoodEnergyHistory() {
    const { reflections } = usePage<MoodHistoryProps>().props;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<MoodName | 'Semua'>('Semua');
    const [selectedReflectionId, setSelectedReflectionId] = useState<
        number | null
    >(reflections[0]?.id ?? null);

    const sortedReflections = useMemo(
        () =>
            [...reflections].sort(
                (first, second) => second.timestamp - first.timestamp,
            ),
        [reflections],
    );

    const filteredReflections = useMemo(() => {
        const query = search.trim().toLowerCase();

        return sortedReflections.filter((reflection) => {
            const matchesMood =
                filter === 'Semua' || reflection.mood === filter;
            const matchesSearch =
                !query ||
                `${reflection.mood} ${reflection.note} ${reflection.dateLabel} ${reflection.timeLabel}`
                    .toLowerCase()
                    .includes(query);

            return matchesMood && matchesSearch;
        });
    }, [filter, search, sortedReflections]);

    const selectedReflection =
        filteredReflections.find(
            (reflection) => reflection.id === selectedReflectionId,
        ) ?? filteredReflections[0];

    const averageEnergy = reflections.length
        ? formatOneDecimal(
              reflections.reduce(
                  (total, reflection) => total + reflection.energy,
                  0,
              ) / reflections.length,
          )
        : '—';

    const averageFocus = reflections.length
        ? formatOneDecimal(
              reflections.reduce(
                  (total, reflection) => total + reflection.focus,
                  0,
              ) / reflections.length,
          )
        : '—';

    const moodDistribution = moods
        .map((mood) => ({
            mood,
            count: reflections.filter((reflection) => reflection.mood === mood)
                .length,
        }))
        .sort((first, second) => second.count - first.count);

    const dominantMood = moodDistribution[0];
    const dominantMoodPercent =
        reflections.length && dominantMood
            ? Math.round((dominantMood.count / reflections.length) * 100)
            : 0;
    const uniqueDays = new Set(
        reflections.map((reflection) => reflection.dateLabel),
    ).size;

    return (
        <>
            <Head title="Detail Riwayat Mood & Refleksi" />
            <div className="seimba-dashboard mood-energy-history-page">
                <SeimbaSidebar
                    activePage="mood-energy"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />
                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header mood-history__header">
                        <div>
                            <Link
                                href="/mood-energy"
                                className="mood-history__breadcrumb"
                            >
                                <ArrowLeft aria-hidden="true" />
                                Mood & Energy
                                <span>/</span>
                                Detail Riwayat
                            </Link>
                            <h1>Detail Riwayat Mood & Refleksi</h1>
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
                            <Link
                                href="/mood-energy"
                                className="mood-history__add"
                            >
                                <span aria-hidden="true">+</span>
                                Tambah Refleksi
                            </Link>
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="mood-history__content">
                        <MoodHistorySummaryGrid
                            totalReflections={reflections.length}
                            uniqueDays={uniqueDays}
                            dominantMoodLabel={
                                reflections.length && dominantMood
                                    ? dominantMood.mood
                                    : '—'
                            }
                            dominantMoodPercent={dominantMoodPercent}
                            averageEnergy={averageEnergy}
                            averageFocus={averageFocus}
                        />

                        <MoodHistoryFilterBar
                            filter={filter}
                            filteredCount={filteredReflections.length}
                            onFilterChange={setFilter}
                        />

                        <div className="mood-history__columns">
                            <MoodHistoryEntryList
                                reflections={filteredReflections}
                                selectedId={selectedReflection?.id}
                                onSelect={setSelectedReflectionId}
                            />

                            <aside className="mood-history__details">
                                {selectedReflection ? (
                                    <>
                                        <MoodHistoryDetailCard
                                            reflection={selectedReflection}
                                        />
                                        <MoodHistoryDistributionCard
                                            distribution={moodDistribution}
                                            totalReflections={
                                                reflections.length
                                            }
                                        />
                                    </>
                                ) : (
                                    <p className="mood-history__empty">
                                        Pilih catatan untuk melihat detail.
                                    </p>
                                )}
                            </aside>
                        </div>

                        <footer className="mood-history__footer">
                            <ShieldCheck aria-hidden="true" />
                            Riwayat refleksi tersimpan di akunmu. Rata-rata
                            fokus {averageFocus}/5.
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
