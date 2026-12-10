import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeft,
    ArrowRight,
    Battery,
    Bell,
    BookOpen,
    Focus,
    Leaf,
    Search,
    ShieldCheck,
    Smile,
    Sprout,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import '../../css/dashboard.css';
import '../../css/mood-energy.css';
import '../../css/mood-energy-history.css';
import {
    useSeimbaDemoTasks,
    type MoodName,
} from '@/components/seimba-demo-context';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaSidebar from '@/components/seimba-sidebar';

const moods: MoodName[] = ['Tenang', 'Bahagia', 'Fokus', 'Lelah', 'Tegang'];
const moodIcons = {
    Tenang: Sprout,
    Bahagia: Smile,
    Fokus: Focus,
    Lelah: Battery,
    Tegang: Activity,
};

export default function MoodEnergyHistory() {
    const { auth } = usePage().props;
    const { reflections, selectedReflectionId, setSelectedReflectionId } =
        useSeimbaDemoTasks();
    const [assistantOpen, setAssistantOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<MoodName | 'Semua'>('Semua');
    const userName = auth.user?.name || 'Nadia Kusuma';
    const initials = userName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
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
        ? (
              reflections.reduce(
                  (total, reflection) => total + reflection.energy,
                  0,
              ) / reflections.length
          ).toLocaleString('id-ID', {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
          })
        : '—';
    const averageFocus = reflections.length
        ? (
              reflections.reduce(
                  (total, reflection) => total + reflection.focus,
                  0,
              ) / reflections.length
          ).toLocaleString('id-ID', {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
          })
        : '—';
    const moodDistribution = moods
        .map((mood) => ({
            mood,
            count: reflections.filter((reflection) => reflection.mood === mood)
                .length,
        }))
        .sort((first, second) => second.count - first.count);
    const dominantMood = moodDistribution[0];
    const dominantMoodPercent = reflections.length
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
                                Mood &amp; Energy
                                <span>/</span>
                                Detail Riwayat
                            </Link>
                            <h1>Detail Riwayat Mood &amp; Refleksi</h1>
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
                            <button
                                className="seimba-dashboard__notification"
                                type="button"
                                aria-label="Notifikasi"
                            >
                                <Bell aria-hidden="true" />
                            </button>
                            <span
                                className="seimba-dashboard__avatar"
                                aria-label={`Akun ${userName}`}
                                title={userName}
                            >
                                {initials}
                            </span>
                        </div>
                    </header>

                    <div className="mood-history__content">
                        <section
                            className="mood-history__summary"
                            aria-label="Ringkasan refleksi"
                        >
                            <article>
                                <span>Total Refleksi</span>
                                <strong>{reflections.length} Catatan</strong>
                                <small>{uniqueDays} hari tercatat</small>
                                <i>
                                    <BookOpen aria-hidden="true" />
                                </i>
                            </article>
                            <article>
                                <span>Mood Dominan</span>
                                <strong>{dominantMood?.mood ?? '—'}</strong>
                                <small>
                                    {dominantMoodPercent}% dari catatan bulan
                                    ini
                                </small>
                                <i>
                                    <Leaf aria-hidden="true" />
                                </i>
                            </article>
                            <article>
                                <span>Rata-rata Energi &amp; Fokus</span>
                                <strong>{averageEnergy} / 5</strong>
                                <small>
                                    {averageFocus} / 5 fokus • Stabil 7 hari
                                    terakhir
                                </small>
                                <i>
                                    <Activity aria-hidden="true" />
                                </i>
                            </article>
                        </section>

                        <div className="mood-history__filters">
                            <div
                                className="mood-history__filter-list"
                                role="group"
                                aria-label="Filter mood"
                            >
                                {(['Semua', ...moods] as const).map((mood) => (
                                    <button
                                        type="button"
                                        key={mood}
                                        className={
                                            filter === mood ? 'is-active' : ''
                                        }
                                        aria-pressed={filter === mood}
                                        onClick={() => setFilter(mood)}
                                    >
                                        {mood}
                                    </button>
                                ))}
                            </div>
                            <span aria-live="polite">
                                Menampilkan {filteredReflections.length} catatan
                            </span>
                        </div>

                        <div className="mood-history__columns">
                            <section
                                className="mood-history__list"
                                aria-label="Daftar riwayat refleksi"
                            >
                                {filteredReflections.length > 0 ? (
                                    filteredReflections.map((reflection) => {
                                        const Icon = moodIcons[reflection.mood];

                                        return (
                                            <button
                                                type="button"
                                                className={`mood-history__entry${selectedReflection?.id === reflection.id ? ' is-selected' : ''}`}
                                                key={reflection.id}
                                                aria-pressed={
                                                    selectedReflection?.id ===
                                                    reflection.id
                                                }
                                                onClick={() =>
                                                    setSelectedReflectionId(
                                                        reflection.id,
                                                    )
                                                }
                                            >
                                                <span className="mood-history__entry-icon">
                                                    <Icon aria-hidden="true" />
                                                </span>
                                                <span className="mood-history__entry-body">
                                                    <span className="mood-history__entry-title">
                                                        <strong>
                                                            {
                                                                reflection.dateLabel
                                                            }
                                                        </strong>
                                                        <small>
                                                            {
                                                                reflection.timeLabel
                                                            }
                                                        </small>
                                                    </span>
                                                    <span className="mood-history__entry-badges">
                                                        <span>
                                                            {reflection.mood}
                                                        </span>
                                                        <span>+10 Poin</span>
                                                    </span>
                                                    <span className="mood-history__entry-note">
                                                        {reflection.note}
                                                    </span>
                                                    <span className="mood-history__entry-footer">
                                                        Energi:{' '}
                                                        {reflection.energy}
                                                        /5
                                                        <span>
                                                            Fokus:{' '}
                                                            {reflection.focus}/5
                                                        </span>
                                                        Detail catatan
                                                        <ArrowRight aria-hidden="true" />
                                                    </span>
                                                </span>
                                            </button>
                                        );
                                    })
                                ) : (
                                    <p className="mood-history__empty">
                                        Belum ada catatan yang cocok dengan
                                        pencarian atau filter ini.
                                    </p>
                                )}
                            </section>

                            <aside className="mood-history__details">
                                {selectedReflection ? (
                                    <>
                                        <section className="mood-history__detail-card">
                                            <div className="mood-history__detail-heading">
                                                <div>
                                                    <h2>Detail Catatan</h2>
                                                    <span>
                                                        {
                                                            selectedReflection.mood
                                                        }
                                                    </span>
                                                </div>
                                            </div>
                                            <strong>
                                                {selectedReflection.dateLabel}
                                            </strong>
                                            <small>
                                                {selectedReflection.timeLabel}
                                            </small>
                                            <div className="mood-history__levels">
                                                <span>
                                                    <small>
                                                        Tingkat Energi
                                                    </small>
                                                    <strong>
                                                        {
                                                            selectedReflection.energy
                                                        }
                                                        /5
                                                    </strong>
                                                </span>
                                                <span>
                                                    <small>Tingkat Fokus</small>
                                                    <strong>
                                                        {
                                                            selectedReflection.focus
                                                        }
                                                        /5
                                                    </strong>
                                                </span>
                                            </div>
                                            <h3>Refleksi</h3>
                                            <p>{selectedReflection.note}</p>
                                            <div className="mood-history__tags">
                                                <span>Jeda Sejenak</span>
                                                <span>Tanpa Ponsel</span>
                                                <span>+10 Garden Poin</span>
                                            </div>
                                        </section>

                                        <section className="mood-history__distribution">
                                            <div>
                                                <h2>Distribusi Mood</h2>
                                                <span>
                                                    {reflections.length} catatan
                                                </span>
                                            </div>
                                            {moodDistribution.map(
                                                ({ mood, count }) => {
                                                    const percent =
                                                        reflections.length > 0
                                                            ? Math.round(
                                                                  (count /
                                                                      reflections.length) *
                                                                      100,
                                                              )
                                                            : 0;

                                                    return (
                                                        <div
                                                            className="mood-history__mood-row"
                                                            key={mood}
                                                        >
                                                            <span>
                                                                {mood}
                                                                <strong>
                                                                    {percent}%
                                                                </strong>
                                                            </span>
                                                            <i>
                                                                <b
                                                                    style={{
                                                                        width: `${percent}%`,
                                                                    }}
                                                                />
                                                            </i>
                                                        </div>
                                                    );
                                                },
                                            )}
                                            <Link href="/mood-energy">
                                                Kembali ke Mood &amp; Energy
                                                <ArrowRight aria-hidden="true" />
                                            </Link>
                                        </section>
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
                            Riwayat refleksi demo tersimpan selama sesi ini.
                            Rata-rata fokus {averageFocus}/5.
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
