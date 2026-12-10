import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    BatteryLow,
    Bell,
    BookOpen,
    Check,
    CheckCircle2,
    Circle,
    Focus,
    Search,
    ShieldCheck,
    Smile,
    Sprout,
    Sunrise,
    Trees,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/mood-energy.css';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    useSeimbaDemoTasks,
    type MoodName,
} from '@/components/seimba-demo-context';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaSidebar from '@/components/seimba-sidebar';

const moodOptions = [
    { name: 'Tenang', icon: Sprout },
    { name: 'Bahagia', icon: Smile },
    { name: 'Fokus', icon: Focus },
    { name: 'Lelah', icon: BatteryLow },
    { name: 'Tegang', icon: Sunrise },
] satisfies { name: MoodName; icon: typeof Activity }[];

const chartDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const taskIcons = {
    focus: CheckCircle2,
    walk: Trees,
    study: BookOpen,
    other: Activity,
};

export default function MoodEnergy() {
    const { auth } = usePage().props;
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
    const userName = auth.user?.name || 'Nadia Kusuma';
    const initials = userName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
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

                    <div className="mood-energy-page__content">
                        <section
                            className="mood-energy__chart-card"
                            aria-labelledby="trend-title"
                        >
                            <div className="mood-energy__chart-heading">
                                <div className="mood-energy__chart-title">
                                    <h2 id="trend-title">
                                        Tren Energi & Fokus (7 Hari)
                                    </h2>
                                    <span>Rata-rata 3,8</span>
                                </div>
                                <div className="mood-energy__chart-legend">
                                    <span>
                                        <i className="is-energy" />
                                        Energi
                                    </span>
                                    <span>
                                        <i className="is-focus" />
                                        Fokus
                                    </span>
                                    <strong>+35% tugas saat E+4</strong>
                                </div>
                            </div>
                            <div className="mood-energy__chart">
                                <svg
                                    viewBox="0 0 680 170"
                                    role="img"
                                    aria-label="Grafik tren energi dan fokus selama tujuh hari"
                                    preserveAspectRatio="none"
                                >
                                    {[30, 58, 86, 114, 142].map((y, index) => (
                                        <g key={y}>
                                            <line
                                                x1="52"
                                                x2="653"
                                                y1={y}
                                                y2={y}
                                                className="mood-energy__chart-grid"
                                            />
                                            <text
                                                x="31"
                                                y={y + 3}
                                                className="mood-energy__chart-axis"
                                            >
                                                {5 - index}
                                            </text>
                                        </g>
                                    ))}
                                    <path
                                        className="mood-energy__area"
                                        d="M58 58 C94 58 112 86 158 86 S218 30 258 30 S315 114 358 114 S419 58 458 58 S524 58 558 58 S618 58 648 58 L648 142 L58 142 Z"
                                    />
                                    <path
                                        className="mood-energy__line mood-energy__line--energy"
                                        d="M58 58 C94 58 112 86 158 86 S218 30 258 30 S315 114 358 114 S419 58 458 58 S524 58 558 58 S618 58 648 58"
                                    />
                                    <path
                                        className="mood-energy__line mood-energy__line--focus"
                                        d="M58 58 C95 58 119 58 158 58 S218 58 258 58 S319 86 358 86 S420 86 458 86 S522 58 558 58 S615 58 648 58"
                                    />
                                    {[58, 158, 258, 358, 458, 558, 648].map(
                                        (x, index) => (
                                            <g key={x}>
                                                <circle
                                                    cx={x}
                                                    cy={
                                                        [
                                                            58, 86, 30, 114, 58,
                                                            58, 58,
                                                        ][index]
                                                    }
                                                    r="4"
                                                    className="mood-energy__point mood-energy__point--energy"
                                                />
                                                <circle
                                                    cx={x}
                                                    cy={
                                                        [
                                                            58, 58, 58, 86, 86,
                                                            58, 58,
                                                        ][index]
                                                    }
                                                    r="3.5"
                                                    className="mood-energy__point mood-energy__point--focus"
                                                />
                                                <text
                                                    x={x}
                                                    y="160"
                                                    textAnchor="middle"
                                                    className="mood-energy__chart-day"
                                                >
                                                    {chartDays[index]}
                                                </text>
                                            </g>
                                        ),
                                    )}
                                </svg>
                            </div>
                        </section>

                        <section className="mood-energy__reflection-card">
                            <form
                                className="mood-energy__checkin"
                                onSubmit={saveReflection}
                            >
                                <div className="mood-energy__section-heading">
                                    <h2>Kondisi hari ini</h2>
                                    <span>{dateLabel}</span>
                                </div>

                                <fieldset className="mood-energy__choice-group">
                                    <legend>Mood</legend>
                                    <div className="mood-energy__mood-options">
                                        {moodOptions.map(
                                            ({ name, icon: Icon }) => (
                                                <button
                                                    type="button"
                                                    className={
                                                        mood === name
                                                            ? 'is-selected'
                                                            : undefined
                                                    }
                                                    aria-pressed={mood === name}
                                                    key={name}
                                                    onClick={() => {
                                                        setMood(name);
                                                    }}
                                                >
                                                    <Icon aria-hidden="true" />
                                                    {name}
                                                </button>
                                            ),
                                        )}
                                    </div>
                                </fieldset>

                                <div className="mood-energy__levels">
                                    <fieldset className="mood-energy__choice-group">
                                        <legend>
                                            <span>Energi</span>
                                            <small>{energy} / 5</small>
                                        </legend>
                                        <div
                                            className="mood-energy__level-options"
                                            role="group"
                                            aria-label="Pilih level energi"
                                        >
                                            {[1, 2, 3, 4, 5].map((level) => (
                                                <button
                                                    type="button"
                                                    aria-pressed={
                                                        energy === level
                                                    }
                                                    className={
                                                        energy === level
                                                            ? 'is-selected'
                                                            : undefined
                                                    }
                                                    key={level}
                                                    onClick={() => {
                                                        setEnergy(level);
                                                    }}
                                                >
                                                    {level}
                                                </button>
                                            ))}
                                        </div>
                                    </fieldset>
                                    <fieldset className="mood-energy__choice-group">
                                        <legend>
                                            <span>Fokus</span>
                                            <small>{focus} / 5</small>
                                        </legend>
                                        <div
                                            className="mood-energy__level-options"
                                            role="group"
                                            aria-label="Pilih level fokus"
                                        >
                                            {[1, 2, 3, 4, 5].map((level) => (
                                                <button
                                                    type="button"
                                                    aria-pressed={
                                                        focus === level
                                                    }
                                                    className={
                                                        focus === level
                                                            ? 'is-selected'
                                                            : undefined
                                                    }
                                                    key={level}
                                                    onClick={() => {
                                                        setFocus(level);
                                                    }}
                                                >
                                                    {level}
                                                </button>
                                            ))}
                                        </div>
                                    </fieldset>
                                </div>

                                <label className="mood-energy__note">
                                    <span>Catatan (opsional)</span>
                                    <textarea
                                        placeholder="Tulis catatan singkat hari ini..."
                                        rows={2}
                                        value={note}
                                        onChange={(event) =>
                                            setNote(event.target.value)
                                        }
                                    />
                                </label>
                                <div className="mood-energy__save-row">
                                    <button
                                        className="mood-energy__save"
                                        type="submit"
                                    >
                                        <CheckCircle2 aria-hidden="true" />
                                        Simpan Refleksi
                                    </button>
                                </div>
                            </form>

                            <aside className="mood-energy__history">
                                <div className="mood-energy__section-heading">
                                    <h2>Riwayat refleksi</h2>
                                    <Link
                                        href="/mood-energy/history"
                                        className="mood-energy__history-link"
                                    >
                                        Lihat semua
                                    </Link>
                                </div>
                                {filteredReflections.length > 0 ? (
                                    <ul>
                                        {filteredReflections
                                            .slice(0, 3)
                                            .map((reflection) => (
                                                <li key={reflection.id}>
                                                    <div>
                                                        <span className="mood-energy__history-mood">
                                                            {reflection.mood}
                                                        </span>
                                                        <span>
                                                            E{reflection.energy}
                                                        </span>
                                                        <span>
                                                            F{reflection.focus}
                                                        </span>
                                                        <time>
                                                            {
                                                                reflection.dateLabel
                                                            }
                                                            ,{' '}
                                                            {
                                                                reflection.timeLabel.split(
                                                                    ' • ',
                                                                )[0]
                                                            }
                                                        </time>
                                                    </div>
                                                    <p>{reflection.note}</p>
                                                </li>
                                            ))}
                                    </ul>
                                ) : (
                                    <p className="mood-energy__empty">
                                        Tidak ada refleksi yang cocok dengan
                                        pencarianmu.
                                    </p>
                                )}
                            </aside>
                        </section>

                        <section className="mood-energy__recommendations">
                            <div className="mood-energy__recommendation-heading">
                                <span>REKOMENDASI</span>
                                <h2>Ritme optimal untuk fokus</h2>
                                <span className="mood-energy__recommendation-mood">
                                    {mood} • E{energy} • F{focus}
                                </span>
                            </div>
                            <div className="mood-energy__task-list">
                                {tasks.map((task) => {
                                    const Icon = taskIcons[task.icon];

                                    return (
                                        <button
                                            type="button"
                                            className={`mood-energy__task${task.done ? ' is-done' : ''}`}
                                            key={task.id}
                                            aria-pressed={task.done}
                                            onClick={() => toggleTask(task.id)}
                                        >
                                            <span className="mood-energy__task-icon">
                                                {task.done ? (
                                                    <Check aria-hidden="true" />
                                                ) : (
                                                    <Icon aria-hidden="true" />
                                                )}
                                            </span>
                                            <span className="mood-energy__task-copy">
                                                <strong>{task.title}</strong>
                                                <small>{task.category}</small>
                                            </span>
                                            <span className="mood-energy__task-time">
                                                {task.done
                                                    ? 'Selesai'
                                                    : task.duration}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            {allTasksDone && (
                                <p
                                    className="mood-energy__all-done"
                                    role="status"
                                >
                                    <CheckCircle2 aria-hidden="true" />
                                    Semua tugas hari ini selesai. Hebat!
                                </p>
                            )}
                        </section>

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
            <Dialog
                open={savedReflectionId !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSavedReflectionId(null);
                    }
                }}
            >
                <DialogContent className="mood-energy__success-dialog">
                    <span className="mood-energy__success-icon">
                        <BookOpen aria-hidden="true" />
                    </span>
                    <DialogTitle>Refleksi Berhasil Disimpan!</DialogTitle>
                    <DialogDescription>
                        Catatan refleksi harianmu tentang{' '}
                        {mood === 'Tenang'
                            ? 'Ketenangan'
                            : mood === 'Bahagia'
                              ? 'Rasa Syukur'
                              : mood === 'Fokus'
                                ? 'Fokus'
                                : mood === 'Lelah'
                                  ? 'Pemulihan'
                                  : 'Mengelola Stres'}{' '}
                        telah tersimpan di jurnalmu.
                    </DialogDescription>
                    <div className="mood-energy__success-reward">
                        <span>
                            <Sprout aria-hidden="true" />
                            +10 Garden Poin
                        </span>
                        <i />
                        <span>
                            <BookOpen aria-hidden="true" />
                            Jurnal Harian
                        </span>
                    </div>
                    <Link
                        href="/mood-energy/history"
                        className="mood-energy__success-link"
                        onClick={() => {
                            setSelectedReflectionId(savedReflectionId);
                            setSavedReflectionId(null);
                        }}
                    >
                        Lihat Detail Refleksi
                    </Link>
                </DialogContent>
            </Dialog>
            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
