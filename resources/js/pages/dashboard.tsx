import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Bell,
    Check,
    Clock3,
    Crosshair,
    ListTodo,
    Plus,
    Search,
    ShieldCheck,
    Smartphone,
    Smile,
    Sparkles,
    Sprout,
    Trophy,
    X,
    Zap,
    type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/seimba-garden.css';
import SeimbaGardenScene, {
    getGardenProgress,
} from '@/components/seimba-garden-scene';
import { useSeimbaDemoTasks } from '@/components/seimba-demo-context';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaSidebar from '@/components/seimba-sidebar';

const metrics: {
    title: string;
    value: string;
    note: string;
    progress: number;
    icon: LucideIcon;
}[] = [
    {
        title: 'Smart Task Planner',
        value: '3 / 5',
        note: '60% tugas hari ini',
        progress: 60,
        icon: ListTodo,
    },
    {
        title: 'Mood & Energy',
        value: '8 / 10',
        note: 'Fokus stabil • Baik',
        progress: 80,
        icon: Smile,
    },
    {
        title: 'Digital Detox Quest',
        value: '2 / 6',
        note: '48 poin terkumpul',
        progress: 33,
        icon: Smartphone,
    },
    {
        title: 'Tahap 3 • SEIMBA Garden',
        value: '70%',
        note: 'Taman Rindang',
        progress: 70,
        icon: Sprout,
    },
];

const habits = [
    { title: 'Hidrasi minimal 2 liter', days: 6 },
    { title: 'Jalan kaki 30 menit', days: 5 },
    { title: 'Tidur sebelum 23.00 WIB', days: 7 },
];
const weekDays = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];

export default function Dashboard() {
    const { auth } = usePage().props;
    const {
        tasks,
        completedTasks,
        todayCheckIn,
        addTask: addDemoTask,
        toggleTask,
        gardenPoints,
        gardenGrowthPoints,
        plantedGardenItems,
    } = useSeimbaDemoTasks();
    const [taskDraft, setTaskDraft] = useState('');
    const [search, setSearch] = useState('');
    const [searchStatus, setSearchStatus] = useState('');
    const [assistantOpen, setAssistantOpen] = useState(false);
    const latestTasks = [...tasks]
        .sort((first, second) => second.id - first.id)
        .slice(0, 3);
    const gardenProgress = getGardenProgress(gardenGrowthPoints);
    const dashboardMetrics = metrics.map((metric) =>
        metric.icon === Sprout
            ? {
                  ...metric,
                  title: `Tahap ${gardenProgress.stage} • SEIMBA Garden`,
                  value: `${gardenProgress.progress}%`,
                  note: `${gardenPoints} poin tersedia`,
                  progress: gardenProgress.progress,
              }
            : metric,
    );
    const userName = auth.user?.name || 'Nadia Kusuma';
    const initials = userName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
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
            keywords: metrics.map((metric) => metric.title).join(' '),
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
    const searchQuery = search.trim().toLocaleLowerCase('id-ID');
    const searchResults = searchQuery
        ? searchableItems
              .filter((item) =>
                  `${item.label} ${item.keywords}`
                      .toLocaleLowerCase('id-ID')
                      .includes(searchQuery),
              )
              .slice(0, 6)
        : [];

    const selectSearchResult = (item: (typeof searchableItems)[number]) => {
        document.getElementById(item.section)?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
        });
        setSearchStatus(`Menampilkan ${item.label}.`);
    };

    const addTask = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const title = taskDraft.trim();

        if (!title) {
            return;
        }

        addDemoTask(title);
        setTaskDraft('');
    };

    const searchDashboard = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const result = searchResults[0];

        if (!searchQuery) {
            setSearchStatus('');
        } else if (result) {
            selectSearchResult(result);
        } else {
            setSearchStatus(
                `Tidak ada hasil untuk “${search.trim()}”. Coba kata kunci lain.`,
            );
        }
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
                    <header className="seimba-dashboard__header" id="dashboard">
                        <div>
                            <span>Selamat pagi,</span>
                            <h1>{userName}</h1>
                            <p>
                                Langkahmu hari ini sudah sangat baik. Teruskan
                                ritme sehatmu.
                            </p>
                        </div>
                        <div className="seimba-dashboard__header-actions">
                            <form
                                className="seimba-dashboard__search"
                                role="search"
                                onSubmit={searchDashboard}
                            >
                                <Search aria-hidden="true" />
                                <input
                                    aria-label="Cari kegiatan atau bagian"
                                    placeholder="Cari tugas, fitur, atau kebiasaan..."
                                    value={search}
                                    aria-expanded={searchResults.length > 0}
                                    aria-controls="dashboard-search-results"
                                    aria-autocomplete="list"
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setSearchStatus('');
                                    }}
                                />
                                {search && (
                                    <button
                                        className="seimba-dashboard__search-clear"
                                        type="button"
                                        aria-label="Hapus pencarian"
                                        onClick={() => {
                                            setSearch('');
                                            setSearchStatus('');
                                        }}
                                    >
                                        <X aria-hidden="true" />
                                    </button>
                                )}
                                {searchQuery && (
                                    <div
                                        className="seimba-dashboard__search-results"
                                        id="dashboard-search-results"
                                        role="listbox"
                                        aria-label="Hasil pencarian dashboard"
                                    >
                                        {searchResults.length > 0 ? (
                                            searchResults.map((item) => (
                                                <button
                                                    type="button"
                                                    role="option"
                                                    aria-selected="false"
                                                    key={`${item.section}-${item.label}`}
                                                    onClick={() =>
                                                        selectSearchResult(item)
                                                    }
                                                >
                                                    <Search aria-hidden="true" />
                                                    <span>{item.label}</span>
                                                    <small>
                                                        {item.section ===
                                                        'task-planner'
                                                            ? 'Tugas'
                                                            : 'Dashboard'}
                                                    </small>
                                                </button>
                                            ))
                                        ) : (
                                            <p>
                                                Tidak ada hasil. Coba “tugas”,
                                                “mood”, atau “screen time”.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </form>
                            <button
                                className="seimba-dashboard__notification"
                                type="button"
                                aria-label="Notifikasi, 2 pengingat"
                                title="2 pengingat hari ini"
                            >
                                <Bell aria-hidden="true" />
                                <i />
                            </button>
                            <span
                                className="seimba-dashboard__avatar"
                                title={userName}
                                aria-label={`Akun ${userName}`}
                            >
                                {initials}
                            </span>
                        </div>
                        {searchStatus && (
                            <span
                                className="seimba-dashboard__search-status"
                                role="status"
                            >
                                {searchStatus}
                            </span>
                        )}
                    </header>

                    <div className="seimba-dashboard__content">
                        <section
                            className="seimba-dashboard__recommendation"
                            id="ai-assistant"
                        >
                            <img
                                src="/images/seimba_ilustrasi_pengingat_pagi.jpeg"
                                alt=""
                            />
                            <div>
                                <span className="seimba-dashboard__eyebrow">
                                    REKOMENDASI PERSONAL
                                </span>
                                <h2>
                                    Tutup sisa 1.760 langkah dengan jalan santai
                                    15 menit sore ini.
                                </h2>
                                <p>
                                    Berdasarkan energi Anda di level 4/5 dan
                                    waktu layar 4j 15m hari ini, bergerak ringan
                                    akan membantu menyegarkan fokus.
                                </p>
                                <a href="#task-planner">
                                    <Sparkles aria-hidden="true" />
                                    Mulai sesi 15 menit
                                </a>
                            </div>
                        </section>

                        <div className="seimba-dashboard__top-grid">
                            <section
                                className="seimba-dashboard__mood"
                                id="mood-energy"
                            >
                                <div className="seimba-dashboard__card-heading">
                                    <div>
                                        <h2>Mood & Energy</h2>
                                        <p>Perhatikan kondisi dirimu</p>
                                    </div>
                                </div>
                                {todayCheckIn ? (
                                    <div className="seimba-dashboard__checkin-result">
                                        <span className="seimba-dashboard__checkin-success">
                                            <span>
                                                <Check aria-hidden="true" />
                                            </span>
                                            <Sparkles aria-hidden="true" />
                                        </span>
                                        <strong>
                                            Check-in hari ini tercatat
                                        </strong>
                                        <div className="seimba-dashboard__checkin-pills">
                                            <span>
                                                <Smile aria-hidden="true" />
                                                Mood: {todayCheckIn.mood}
                                            </span>
                                            <span>
                                                <Zap aria-hidden="true" />
                                                Energi {todayCheckIn.energy}/5
                                            </span>
                                            <span>
                                                <Crosshair aria-hidden="true" />
                                                Fokus {todayCheckIn.focus}/5
                                            </span>
                                        </div>
                                        {todayCheckIn.note && (
                                            <p className="seimba-dashboard__checkin-note">
                                                “{todayCheckIn.note}”
                                            </p>
                                        )}
                                        <Link
                                            href="/mood-energy"
                                            className="seimba-dashboard__checkin is-saved"
                                        >
                                            Perbarui Check-in
                                            <ArrowRight aria-hidden="true" />
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="seimba-dashboard__checkin-empty">
                                        <span>
                                            <Smile aria-hidden="true" />
                                        </span>
                                        <strong>
                                            Belum ada check-in hari ini
                                        </strong>
                                        <p>
                                            Catat mood dan level energimu hari
                                            ini dalam hitungan detik.
                                        </p>
                                        <Link
                                            href="/mood-energy"
                                            className="seimba-dashboard__checkin"
                                        >
                                            <Sparkles aria-hidden="true" />
                                            Check-in Sekarang
                                        </Link>
                                    </div>
                                )}
                            </section>
                            <section
                                className="seimba-dashboard__card seimba-dashboard__screen"
                                id="digital-detox"
                            >
                                <div className="seimba-dashboard__card-heading">
                                    <div>
                                        <h2>Ringkasan screen time</h2>
                                        <p>Pemakaian layar hari ini</p>
                                    </div>
                                    <span className="seimba-dashboard__screen-change">
                                        -15% vs kemarin
                                    </span>
                                </div>
                                <div className="seimba-dashboard__screen-total">
                                    <strong>4j 15m</strong>
                                    <small>Batas: 6j 00m</small>
                                </div>
                                <div
                                    className="seimba-dashboard__screen-bar"
                                    aria-label="Pemakaian layar 4 jam 15 menit dari batas 6 jam"
                                >
                                    <i className="productive" />
                                    <i className="communication" />
                                    <i className="entertainment" />
                                </div>
                                <div className="seimba-dashboard__screen-legend">
                                    <span>
                                        <i className="productive" />
                                        Produktif <strong>2j 45m</strong>
                                    </span>
                                    <span>
                                        <i className="communication" />
                                        Komunikasi <strong>50m</strong>
                                    </span>
                                    <span>
                                        <i className="entertainment" />
                                        Hiburan <strong>40m</strong>
                                    </span>
                                </div>
                            </section>
                        </div>

                        <section
                            className="seimba-dashboard__summary"
                            id="activity-summary"
                        >
                            <div className="seimba-dashboard__section-title">
                                <div>
                                    <h2>Ringkasan aktivitas</h2>
                                    <span>HARI INI</span>
                                </div>
                                <small>Diperbarui pukul 16.40 WIB</small>
                            </div>
                            <div className="seimba-dashboard__metric-grid">
                                {dashboardMetrics.map(
                                    ({
                                        title,
                                        value,
                                        note,
                                        progress,
                                        icon: Icon,
                                    }) => (
                                        <article
                                            className="seimba-dashboard__metric"
                                            key={title}
                                        >
                                            <span>
                                                <Icon aria-hidden="true" />
                                            </span>
                                            <strong>{value}</strong>
                                            <small>{title}</small>
                                            <div
                                                className="seimba-dashboard__progress"
                                                aria-label={`${progress}% tercapai`}
                                            >
                                                <i
                                                    style={{
                                                        width: `${progress}%`,
                                                    }}
                                                />
                                            </div>
                                            <p>{note}</p>
                                        </article>
                                    ),
                                )}
                            </div>
                        </section>

                        <div className="seimba-dashboard__columns">
                            <section
                                className="seimba-dashboard__card seimba-dashboard__tasks"
                                id="task-planner"
                            >
                                <div className="seimba-dashboard__card-heading">
                                    <div>
                                        <h2>Daftar tugas</h2>
                                        <p>3 tugas terbaru hari ini</p>
                                    </div>
                                    <span>
                                        {completedTasks}/{tasks.length} selesai
                                    </span>
                                </div>
                                <div className="seimba-dashboard__task-list">
                                    {latestTasks.map((task) => (
                                        <label
                                            className={`seimba-dashboard__task${task.done ? ' is-done' : ''}`}
                                            key={task.id}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={task.done}
                                                onChange={() =>
                                                    toggleTask(task.id)
                                                }
                                            />
                                            <span className="seimba-dashboard__task-check">
                                                <Check aria-hidden="true" />
                                            </span>
                                            <span className="seimba-dashboard__task-title">
                                                {task.title}
                                            </span>
                                            <time>{task.duration}</time>
                                        </label>
                                    ))}
                                </div>
                                <form
                                    className="seimba-dashboard__add-task"
                                    onSubmit={addTask}
                                >
                                    <input
                                        aria-label="Tugas baru"
                                        placeholder="Tambah tugas baru..."
                                        value={taskDraft}
                                        onChange={(event) =>
                                            setTaskDraft(event.target.value)
                                        }
                                    />
                                    <button
                                        type="submit"
                                        aria-label="Tambah tugas"
                                    >
                                        <Plus aria-hidden="true" />
                                        Tambah
                                    </button>
                                </form>
                            </section>

                            <section className="seimba-dashboard__card seimba-dashboard__challenges">
                                <div className="seimba-dashboard__card-heading">
                                    <div>
                                        <h2>Digital Detox Quest</h2>
                                        <p>Tantangan aktif di SEIMBA Garden</p>
                                    </div>
                                    <Trophy aria-hidden="true" />
                                </div>
                                <article className="seimba-dashboard__challenge">
                                    <div>
                                        <strong>Take a Short Break</strong>
                                        <span>2 / 3 sesi</span>
                                    </div>
                                    <div className="seimba-dashboard__progress">
                                        <i style={{ width: '86%' }} />
                                    </div>
                                    <p>10 menit • +20 poin</p>
                                </article>
                                <article className="seimba-dashboard__challenge">
                                    <div>
                                        <strong>Focus Session</strong>
                                        <span>1 / 2 sesi</span>
                                    </div>
                                    <div className="seimba-dashboard__progress">
                                        <i style={{ width: '71%' }} />
                                    </div>
                                    <p>25 menit • +40 poin</p>
                                </article>
                            </section>
                        </div>

                        <div className="seimba-dashboard__columns seimba-dashboard__columns--bottom">
                            <section
                                className="seimba-dashboard__card seimba-dashboard__habits"
                                id="personal-insight"
                            >
                                <div className="seimba-dashboard__card-heading">
                                    <div>
                                        <h2>Statistik kebiasaan</h2>
                                        <p>
                                            Konsistensi 7 hari terakhir
                                            (Sen–Min)
                                        </p>
                                    </div>
                                    <strong>86%</strong>
                                </div>
                                {habits.map((habit) => (
                                    <div
                                        className="seimba-dashboard__habit"
                                        key={habit.title}
                                    >
                                        <div>
                                            <strong>{habit.title}</strong>
                                            <small>
                                                {habit.days}/7 hari tercapai
                                            </small>
                                        </div>
                                        <div
                                            className="seimba-dashboard__week"
                                            aria-label={`${habit.days} dari 7 hari tercapai`}
                                        >
                                            {weekDays.map((day, index) => (
                                                <span
                                                    className={
                                                        index < habit.days
                                                            ? 'is-done'
                                                            : undefined
                                                    }
                                                    key={`${habit.title}-${index}`}
                                                >
                                                    {day}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </section>

                            <section
                                className="seimba-dashboard__card seimba-dashboard__garden"
                                id="seimba-garden"
                            >
                                <div className="seimba-dashboard__garden-banner">
                                    <SeimbaGardenScene
                                        compact
                                        growthPoints={gardenGrowthPoints}
                                        plantedItems={plantedGardenItems}
                                    />
                                    <span>
                                        TAHAP {gardenProgress.stage} •{' '}
                                        {gardenProgress.stage === 4
                                            ? 'SUAKA HIJAU'
                                            : gardenProgress.stage === 3
                                              ? 'TAMAN RINDANG'
                                              : gardenProgress.stage === 2
                                                ? 'KEBUN MUDA'
                                                : 'TUNAS'}
                                    </span>
                                </div>
                                <div className="seimba-dashboard__garden-heading">
                                    <div>
                                        <small>TAMAN VIRTUAL</small>
                                        <h2>SEIMBA Garden</h2>
                                    </div>
                                    <span>{gardenPoints} Poin</span>
                                </div>
                                <p>
                                    {gardenProgress.stage === 4
                                        ? 'Suaka Hijau tercapai'
                                        : `${gardenGrowthPoints} / ${gardenProgress.target} poin menuju tahap selanjutnya`}
                                </p>
                                <div
                                    className="seimba-dashboard__progress"
                                    aria-label={`${gardenProgress.progress}% perkembangan taman`}
                                >
                                    <i
                                        style={{
                                            width: `${gardenProgress.progress}%`,
                                        }}
                                    />
                                </div>
                                <small className="seimba-dashboard__garden-progress">
                                    {gardenProgress.progress}%
                                </small>
                                <Link href="/seimba-garden">
                                    Kunjungi SEIMBA Garden
                                    <ArrowRight aria-hidden="true" />
                                </Link>
                            </section>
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
