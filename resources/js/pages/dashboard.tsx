import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    Bell,
    Bot,
    Brain,
    Check,
    CircleHelp,
    Clock3,
    Droplets,
    Footprints,
    LayoutDashboard,
    Leaf,
    LogIn,
    ListTodo,
    LogOut,
    Moon,
    Plus,
    Search,
    ShieldCheck,
    Smartphone,
    Smile,
    Sparkles,
    Sprout,
    Trophy,
    Zap,
    type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import { logout } from '@/routes';

type Task = {
    id: number;
    title: string;
    time: string;
    done: boolean;
};

const navigation = [
    { title: 'Dashboard', section: 'dashboard', icon: LayoutDashboard },
    { title: 'Mood & Energy', section: 'mood-energy', icon: Smile },
    { title: 'Smart Task Planner', section: 'task-planner', icon: ListTodo },
    {
        title: 'Digital Detox Quest',
        section: 'digital-detox',
        icon: Smartphone,
    },
    { title: 'Seimba Garden', section: 'seimba-garden', icon: Sprout },
    {
        title: 'Personal Insight Report',
        section: 'personal-insight',
        icon: Activity,
    },
    { title: 'AI Assistant', section: 'ai-assistant', icon: Bot },
] satisfies { title: string; section: string; icon: LucideIcon }[];

const moodOptions: { name: string; icon: LucideIcon }[] = [
    { name: 'Tenang', icon: Leaf },
    { name: 'Fokus', icon: Brain },
    { name: 'Lelah', icon: Moon },
    { name: 'Tegang', icon: Zap },
];

const metrics: {
    title: string;
    value: string;
    note: string;
    progress: number;
    icon: LucideIcon;
}[] = [
    {
        title: 'langkah harian',
        value: '6.240',
        note: '78% dari 8.000',
        progress: 78,
        icon: Footprints,
    },
    {
        title: 'menit aktif',
        value: '45 mnt',
        note: '75% target harian',
        progress: 75,
        icon: Activity,
    },
    {
        title: 'asupan air',
        value: '1,6 L',
        note: '80% dari 2,0 L',
        progress: 80,
        icon: Droplets,
    },
    {
        title: 'durasi tidur',
        value: '7 j 15 m',
        note: '90% kualitas pulih',
        progress: 90,
        icon: Moon,
    },
];

const initialTasks: Task[] = [
    {
        id: 1,
        title: 'Minum 500 ml air hangat setelah bangun',
        time: '07.00',
        done: true,
    },
    {
        id: 2,
        title: 'Jalan santai 15 menit sebelum pukul 18.00',
        time: '17.15',
        done: false,
    },
    {
        id: 3,
        title: 'Jeda layar 10 menit & peregangan leher',
        time: '18.00',
        done: false,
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
    const [activeSection, setActiveSection] = useState('dashboard');
    const [mood, setMood] = useState('Tenang');
    const [energy, setEnergy] = useState(4);
    const [checkInStatus, setCheckInStatus] = useState('');
    const [tasks, setTasks] = useState(initialTasks);
    const [taskDraft, setTaskDraft] = useState('');
    const [search, setSearch] = useState('');
    const [searchStatus, setSearchStatus] = useState('');
    const completedTasks = tasks.filter((task) => task.done).length;
    const userName = auth.user?.name || 'Nadia Kusuma';
    const initials = userName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    const submitCheckIn = () => {
        setCheckInStatus(`Check-in demo: ${mood}, energi ${energy}/5.`);
    };

    const addTask = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const title = taskDraft.trim();

        if (!title) {
            return;
        }

        setTasks((current) => [
            ...current,
            { id: Date.now(), title, time: 'Baru', done: false },
        ]);
        setTaskDraft('');
    };

    const searchSection = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const query = search.trim().toLowerCase();
        const result = navigation.find((item) =>
            item.title.toLowerCase().includes(query),
        );

        if (!query) {
            setSearchStatus('');
        } else if (result) {
            setActiveSection(result.section);
            document.getElementById(result.section)?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
            setSearchStatus(`Menampilkan ${result.title}.`);
        } else {
            setSearchStatus('Bagian itu belum tersedia di dashboard demo.');
        }
    };

    return (
        <>
            <Head title="Dashboard" />
            <div className="seimba-dashboard">
                <aside className="seimba-dashboard__sidebar">
                    <a
                        href="#dashboard"
                        className="seimba-dashboard__brand"
                        onClick={() => setActiveSection('dashboard')}
                    >
                        <span className="seimba-dashboard__brand-icon">
                            <Leaf aria-hidden="true" />
                        </span>
                        <span>
                            <strong>SEIMBA</strong>
                            <small>Hari yang lebih seimbang</small>
                        </span>
                    </a>

                    <nav
                        className="seimba-dashboard__nav"
                        aria-label="Navigasi dashboard"
                    >
                        {navigation.map(({ title, section, icon: Icon }) => (
                            <a
                                key={section}
                                href={`#${section}`}
                                className={
                                    activeSection === section
                                        ? 'is-active'
                                        : undefined
                                }
                                aria-current={
                                    activeSection === section
                                        ? 'page'
                                        : undefined
                                }
                                onClick={() => setActiveSection(section)}
                            >
                                <Icon aria-hidden="true" />
                                <span>{title}</span>
                            </a>
                        ))}
                    </nav>

                    <div className="seimba-dashboard__sidebar-footer">
                        <a href="#demo-note">
                            <CircleHelp aria-hidden="true" />
                            Bantuan
                        </a>
                        {auth.user ? (
                            <Link
                                href={logout()}
                                as="button"
                                className="seimba-dashboard__logout"
                            >
                                <LogOut aria-hidden="true" />
                                Keluar
                            </Link>
                        ) : (
                            <Link
                                href="/login"
                                className="seimba-dashboard__logout"
                            >
                                <LogIn aria-hidden="true" />
                                Masuk
                            </Link>
                        )}
                    </div>
                </aside>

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
                                onSubmit={searchSection}
                            >
                                <Search aria-hidden="true" />
                                <input
                                    aria-label="Cari kegiatan atau bagian"
                                    placeholder="Cari kegiatan atau artikel..."
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                />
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
                        <div className="seimba-dashboard__top-grid">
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
                                        Tutup sisa 1.760 langkah dengan jalan
                                        santai 15 menit sore ini.
                                    </h2>
                                    <p>
                                        Gerak ringan yang sesuai dengan energimu
                                        hari ini bisa bantu tubuh tetap segar.
                                    </p>
                                    <a href="#task-planner">
                                        <Sparkles aria-hidden="true" />
                                        Mulai sesi 15 menit
                                    </a>
                                </div>
                            </section>

                            <section
                                className="seimba-dashboard__mood"
                                id="mood-energy"
                            >
                                <div className="seimba-dashboard__card-heading">
                                    <div>
                                        <h2>Mood & energi check-in</h2>
                                        <p>Kondisi diri hari ini</p>
                                    </div>
                                    <span>{mood}</span>
                                </div>
                                <div
                                    className="seimba-dashboard__moods"
                                    role="group"
                                    aria-label="Pilih suasana hati"
                                >
                                    {moodOptions.map(({ name, icon: Icon }) => (
                                        <button
                                            type="button"
                                            key={name}
                                            aria-pressed={mood === name}
                                            className={
                                                mood === name
                                                    ? 'is-selected'
                                                    : undefined
                                            }
                                            onClick={() => setMood(name)}
                                        >
                                            <Icon aria-hidden="true" />
                                            {name}
                                        </button>
                                    ))}
                                </div>
                                <div className="seimba-dashboard__energy">
                                    <div>
                                        <strong>Level energi</strong>
                                        <span>{energy} / 5</span>
                                    </div>
                                    <div
                                        className="seimba-dashboard__energy-steps"
                                        role="group"
                                        aria-label="Pilih level energi"
                                    >
                                        {[1, 2, 3, 4, 5].map((level) => (
                                            <button
                                                type="button"
                                                key={level}
                                                aria-label={`Energi ${level} dari 5`}
                                                aria-pressed={energy === level}
                                                className={
                                                    energy === level
                                                        ? 'is-selected'
                                                        : undefined
                                                }
                                                onClick={() => setEnergy(level)}
                                            >
                                                {level}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <button
                                    className="seimba-dashboard__checkin"
                                    type="button"
                                    onClick={submitCheckIn}
                                >
                                    Check-in
                                </button>
                                {checkInStatus && (
                                    <p
                                        className="seimba-dashboard__feedback"
                                        role="status"
                                    >
                                        {checkInStatus}
                                    </p>
                                )}
                            </section>
                        </div>

                        <section
                            className="seimba-dashboard__summary"
                            id="seimba-garden"
                        >
                            <div className="seimba-dashboard__section-title">
                                <div>
                                    <h2>Ringkasan aktivitas harian</h2>
                                    <span>DATA CONTOH</span>
                                </div>
                                <small>Diperbarui pukul 16.40 WIB</small>
                            </div>
                            <div className="seimba-dashboard__metric-grid">
                                {metrics.map(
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
                                        <p>
                                            Agenda kesehatan & jeda kerja hari
                                            ini
                                        </p>
                                    </div>
                                    <span>
                                        {completedTasks}/{tasks.length} selesai
                                    </span>
                                </div>
                                <div className="seimba-dashboard__task-list">
                                    {tasks.map((task) => (
                                        <label
                                            className={`seimba-dashboard__task${task.done ? ' is-done' : ''}`}
                                            key={task.id}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={task.done}
                                                onChange={() =>
                                                    setTasks((current) =>
                                                        current.map((item) =>
                                                            item.id === task.id
                                                                ? {
                                                                      ...item,
                                                                      done: !item.done,
                                                                  }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                            />
                                            <span className="seimba-dashboard__task-check">
                                                <Check aria-hidden="true" />
                                            </span>
                                            <span className="seimba-dashboard__task-title">
                                                {task.title}
                                            </span>
                                            <time>{task.time}</time>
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
                                        <h2>Progress tantangan</h2>
                                        <p>2 tantangan aktif minggu ini</p>
                                    </div>
                                    <Trophy aria-hidden="true" />
                                </div>
                                <article className="seimba-dashboard__challenge">
                                    <div>
                                        <strong>14 Hari Hidrasi Stabil</strong>
                                        <span>12 / 14 hari</span>
                                    </div>
                                    <div className="seimba-dashboard__progress">
                                        <i style={{ width: '86%' }} />
                                    </div>
                                    <p>86% selesai • 2 hari lagi</p>
                                </article>
                                <article className="seimba-dashboard__challenge">
                                    <div>
                                        <strong>Pekan 8.000 Langkah</strong>
                                        <span>5 / 7 hari</span>
                                    </div>
                                    <div className="seimba-dashboard__progress">
                                        <i style={{ width: '71%' }} />
                                    </div>
                                    <p>71% selesai • Streak 5 hari</p>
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
        </>
    );
}
