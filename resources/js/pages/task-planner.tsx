import { Head, usePage } from '@inertiajs/react';
import {
    Activity,
    Bell,
    BookOpen,
    CalendarClock,
    Check,
    CheckCircle2,
    Clock3,
    Dumbbell,
    Leaf,
    ListTodo,
    Pencil,
    Search,
    Trash2,
    UserRound,
    BriefcaseBusiness,
    Zap,
    type LucideIcon,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/smart-task-planner.css';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    useSeimbaDemoTasks,
    type PlannerCategory,
    type PlannerPriority,
    type PlannerTask,
} from '@/components/seimba-demo-context';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaSidebar from '@/components/seimba-sidebar';

const categories = [
    'Study',
    'Work',
    'Personal',
    'Exercise',
    'Rest',
    'Other',
] as const satisfies readonly PlannerCategory[];

const priorities = ['Rendah', 'Sedang', 'Tinggi'] as const;
type CategoryFilter = 'Semua' | PlannerCategory;

const categoryIcons: Record<PlannerCategory, LucideIcon> = {
    Study: BookOpen,
    Work: BriefcaseBusiness,
    Personal: UserRound,
    Exercise: Dumbbell,
    Rest: Leaf,
    Other: Activity,
};

type NewTaskFields = Omit<PlannerTask, 'id' | 'done'>;

type SuccessState = {
    kind: 'added' | 'edited' | 'deleted';
    task: PlannerTask;
    remaining?: number;
};

function getLocalDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

function getInitialDeadline() {
    const date = new Date();
    date.setHours(16, 0, 0, 0);

    return `${getLocalDate(date)}T16:00`;
}

function isPlannerCategory(value: string): value is PlannerCategory {
    return categories.some((category) => category === value);
}

function isPlannerPriority(value: string): value is PlannerPriority {
    return priorities.some((priority) => priority === value);
}

function getNewTaskFields(
    title: string,
    category: PlannerCategory,
    priority: PlannerPriority,
    deadlineValue: string,
): NewTaskFields {
    const deadline = new Date(deadlineValue);
    const start = new Date(deadline.getTime() - 60 * 60 * 1000);
    const date = getLocalDate(deadline);
    const startTime = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
    const endTime = `${String(deadline.getHours()).padStart(2, '0')}:${String(deadline.getMinutes()).padStart(2, '0')}`;

    return {
        title,
        category,
        priority,
        date,
        startTime,
        endTime,
        note: '',
    };
}

function getScheduleLabel(task: PlannerTask) {
    const label =
        task.date === getLocalDate(new Date())
            ? 'Hari ini'
            : new Intl.DateTimeFormat('id-ID', {
                  day: 'numeric',
                  month: 'short',
              }).format(new Date(`${task.date}T00:00:00`));

    return `${label}, ${task.endTime.replace(':', '.')}`;
}

export default function TaskPlanner() {
    const { auth } = usePage().props;
    const {
        plannerTasks,
        addPlannerTask,
        updatePlannerTask,
        deletePlannerTask,
        togglePlannerTask,
    } = useSeimbaDemoTasks();
    const [assistantOpen, setAssistantOpen] = useState(false);
    const [activeFilter, setActiveFilter] = useState<CategoryFilter>('Semua');
    const [search, setSearch] = useState('');
    const [newTitle, setNewTitle] = useState('');
    const [newCategory, setNewCategory] = useState<PlannerCategory>('Study');
    const [newPriority, setNewPriority] = useState<PlannerPriority>('Sedang');
    const [newDeadline, setNewDeadline] = useState(getInitialDeadline);
    const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);
    const [editFields, setEditFields] = useState<NewTaskFields | null>(null);
    const [taskToDelete, setTaskToDelete] = useState<PlannerTask | null>(null);
    const [success, setSuccess] = useState<SuccessState | null>(null);
    const userName = auth.user?.name || 'Nadia Kusuma';
    const initials = userName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
    const completedCount = plannerTasks.filter((task) => task.done).length;
    const progress = plannerTasks.length
        ? Math.round((completedCount / plannerTasks.length) * 100)
        : 0;
    const searchQuery = search.trim().toLocaleLowerCase('id-ID');
    const filteredTasks = useMemo(() => {
        return plannerTasks.filter((task) => {
            const matchesCategory =
                activeFilter === 'Semua' || task.category === activeFilter;
            const matchesSearch =
                !searchQuery ||
                `${task.title} ${task.category} ${task.priority} ${task.note}`
                    .toLocaleLowerCase('id-ID')
                    .includes(searchQuery);

            return matchesCategory && matchesSearch;
        });
    }, [activeFilter, plannerTasks, searchQuery]);

    const addTask = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const title = newTitle.trim();

        if (!title || !newDeadline) {
            return;
        }

        const task = addPlannerTask(
            getNewTaskFields(title, newCategory, newPriority, newDeadline),
        );

        setNewTitle('');
        setNewCategory('Study');
        setNewPriority('Sedang');
        setNewDeadline(getInitialDeadline());
        setSuccess({ kind: 'added', task });
    };

    const openEditDialog = (task: PlannerTask) => {
        setEditingTask(task);
        setEditFields({
            title: task.title,
            category: task.category,
            priority: task.priority,
            date: task.date,
            startTime: task.startTime,
            endTime: task.endTime,
            note: task.note,
        });
    };

    const saveEdit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!editingTask || !editFields || !editFields.title.trim()) {
            return;
        }

        const updatedTask = {
            ...editingTask,
            ...editFields,
            title: editFields.title.trim(),
        };
        updatePlannerTask(editingTask.id, updatedTask);
        setEditingTask(null);
        setEditFields(null);
        setSuccess({ kind: 'edited', task: updatedTask });
    };

    const confirmDelete = () => {
        if (!taskToDelete) {
            return;
        }

        const deletedTask = taskToDelete;
        deletePlannerTask(deletedTask.id);
        setTaskToDelete(null);
        setSuccess({
            kind: 'deleted',
            task: deletedTask,
            remaining: plannerTasks.length - 1,
        });
    };

    return (
        <>
            <Head title="Smart Task Planner" />
            <div className="seimba-dashboard smart-task-planner">
                <SeimbaSidebar
                    activePage="task-planner"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header smart-task-planner__header">
                        <div>
                            <span>SMART TASK PLANNER</span>
                            <h1>Atur Tugas &amp; Aktivitas Harian</h1>
                            <p>
                                Kelola prioritas, tenggat waktu, dan kategori
                                kegiatan agar tetap seimbang.
                            </p>
                        </div>
                        <div className="seimba-dashboard__header-actions">
                            <label className="seimba-dashboard__search">
                                <Search aria-hidden="true" />
                                <input
                                    aria-label="Cari tugas"
                                    placeholder="Cari tugas..."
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
                                title={userName}
                                aria-label={`Akun ${userName}`}
                            >
                                {initials}
                            </span>
                        </div>
                    </header>

                    <div className="smart-task-planner__content">
                        <div
                            className="smart-task-planner__filters"
                            role="group"
                            aria-label="Filter kategori tugas"
                        >
                            {(['Semua', ...categories] as const).map(
                                (category) => (
                                    <button
                                        type="button"
                                        className={
                                            activeFilter === category
                                                ? 'is-active'
                                                : undefined
                                        }
                                        aria-pressed={activeFilter === category}
                                        key={category}
                                        onClick={() =>
                                            setActiveFilter(category)
                                        }
                                    >
                                        {category}
                                    </button>
                                ),
                            )}
                        </div>

                        <div className="smart-task-planner__layout">
                            <section className="smart-task-planner__task-panel">
                                <header className="smart-task-planner__panel-heading">
                                    <div>
                                        <h2>Daftar tugas aktif</h2>
                                        <p>
                                            Centang untuk menandai selesai, atau
                                            ubah detail tugas
                                        </p>
                                    </div>
                                    <span>{filteredTasks.length} tugas</span>
                                </header>

                                {filteredTasks.length > 0 ? (
                                    <ul className="smart-task-planner__task-list">
                                        {filteredTasks.map((task) => {
                                            const CategoryIcon =
                                                categoryIcons[task.category];

                                            return (
                                                <li
                                                    className={`smart-task-planner__task${task.done ? ' is-done' : ''}`}
                                                    key={task.id}
                                                >
                                                    <label className="smart-task-planner__task-check">
                                                        <input
                                                            type="checkbox"
                                                            checked={task.done}
                                                            aria-label={`${task.done ? 'Tandai belum selesai' : 'Tandai selesai'}: ${task.title}`}
                                                            onChange={() =>
                                                                togglePlannerTask(
                                                                    task.id,
                                                                )
                                                            }
                                                        />
                                                        <span>
                                                            <Check aria-hidden="true" />
                                                        </span>
                                                    </label>
                                                    <div className="smart-task-planner__task-details">
                                                        <strong>
                                                            {task.title}
                                                        </strong>
                                                        <div className="smart-task-planner__task-meta">
                                                            <span className="smart-task-planner__category-tag">
                                                                <CategoryIcon aria-hidden="true" />
                                                                {task.category}
                                                            </span>
                                                            <span
                                                                className={`smart-task-planner__priority-tag is-${task.priority.toLowerCase()}`}
                                                            >
                                                                {task.priority}
                                                            </span>
                                                            <time>
                                                                {getScheduleLabel(
                                                                    task,
                                                                )}
                                                            </time>
                                                        </div>
                                                    </div>
                                                    <div className="smart-task-planner__task-actions">
                                                        <button
                                                            type="button"
                                                            aria-label={`Edit ${task.title}`}
                                                            title="Edit tugas"
                                                            onClick={() =>
                                                                openEditDialog(
                                                                    task,
                                                                )
                                                            }
                                                        >
                                                            <Pencil aria-hidden="true" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            aria-label={`Hapus ${task.title}`}
                                                            title="Hapus tugas"
                                                            onClick={() =>
                                                                setTaskToDelete(
                                                                    task,
                                                                )
                                                            }
                                                        >
                                                            <Trash2 aria-hidden="true" />
                                                        </button>
                                                    </div>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <p className="smart-task-planner__empty">
                                        Tidak ada tugas yang cocok. Coba ubah
                                        kategori atau kata pencarian.
                                    </p>
                                )}
                            </section>

                            <aside className="smart-task-planner__side-column">
                                <section className="smart-task-planner__progress-card">
                                    <div>
                                        <h2>Progres tugas</h2>
                                        <span>
                                            {completedCount} /{' '}
                                            {plannerTasks.length} selesai
                                        </span>
                                    </div>
                                    <div className="smart-task-planner__progress-content">
                                        <div
                                            className="smart-task-planner__progress-ring"
                                            role="img"
                                            aria-label={`${progress}% tugas selesai`}
                                            style={{
                                                background: `conic-gradient(#40532e ${progress}%, #dce8ce ${progress}% 100%)`,
                                            }}
                                        >
                                            <span>{progress}%</span>
                                        </div>
                                        <p>
                                            <strong>Ritme kerja terjaga</strong>
                                            Selesaikan tugas prioritas tinggi
                                            lebih dulu.
                                        </p>
                                    </div>
                                </section>

                                <section className="smart-task-planner__add-panel">
                                    <h2>Tambah tugas baru</h2>
                                    <form onSubmit={addTask}>
                                        <label>
                                            <span>Nama tugas</span>
                                            <input
                                                required
                                                maxLength={120}
                                                placeholder="Contoh: Review materi biokimia"
                                                value={newTitle}
                                                onChange={(event) =>
                                                    setNewTitle(
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </label>
                                        <div className="smart-task-planner__form-row">
                                            <label>
                                                <span>Kategori</span>
                                                <select
                                                    value={newCategory}
                                                    onChange={(event) => {
                                                        if (
                                                            isPlannerCategory(
                                                                event.target
                                                                    .value,
                                                            )
                                                        ) {
                                                            setNewCategory(
                                                                event.target
                                                                    .value,
                                                            );
                                                        }
                                                    }}
                                                >
                                                    {categories.map(
                                                        (category) => (
                                                            <option
                                                                key={category}
                                                                value={category}
                                                            >
                                                                {category}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </label>
                                            <label>
                                                <span>Prioritas</span>
                                                <select
                                                    value={newPriority}
                                                    onChange={(event) => {
                                                        if (
                                                            isPlannerPriority(
                                                                event.target
                                                                    .value,
                                                            )
                                                        ) {
                                                            setNewPriority(
                                                                event.target
                                                                    .value,
                                                            );
                                                        }
                                                    }}
                                                >
                                                    {priorities.map(
                                                        (priority) => (
                                                            <option
                                                                key={priority}
                                                                value={priority}
                                                            >
                                                                {priority}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </label>
                                        </div>
                                        <label>
                                            <span>Deadline</span>
                                            <input
                                                required
                                                type="datetime-local"
                                                value={newDeadline}
                                                onChange={(event) =>
                                                    setNewDeadline(
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                        </label>
                                        <button
                                            className="smart-task-planner__submit"
                                            type="submit"
                                        >
                                            <span aria-hidden="true">+</span>
                                            Tambahkan tugas
                                        </button>
                                    </form>
                                </section>
                            </aside>
                        </div>
                    </div>
                </main>
            </div>

            <Dialog
                open={editingTask !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditingTask(null);
                        setEditFields(null);
                    }
                }}
            >
                <DialogContent className="smart-task-planner__dialog smart-task-planner__edit-dialog">
                    <div className="smart-task-planner__dialog-heading">
                        <span>
                            <ListTodo aria-hidden="true" />
                        </span>
                        <div>
                            <small>SMART TASK PLANNER</small>
                            <DialogTitle>Edit Daftar Tugas</DialogTitle>
                        </div>
                    </div>
                    {editFields && (
                        <form
                            className="smart-task-planner__edit-form"
                            onSubmit={saveEdit}
                        >
                            <label>
                                <span>Judul tugas</span>
                                <input
                                    required
                                    maxLength={120}
                                    value={editFields.title}
                                    onChange={(event) =>
                                        setEditFields({
                                            ...editFields,
                                            title: event.target.value,
                                        })
                                    }
                                />
                            </label>
                            <label>
                                <span>Kategori</span>
                                <select
                                    value={editFields.category}
                                    onChange={(event) => {
                                        if (
                                            isPlannerCategory(
                                                event.target.value,
                                            )
                                        ) {
                                            setEditFields({
                                                ...editFields,
                                                category: event.target.value,
                                            });
                                        }
                                    }}
                                >
                                    {categories.map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <div className="smart-task-planner__edit-schedule">
                                <label>
                                    <span>Tanggal</span>
                                    <input
                                        type="date"
                                        required
                                        value={editFields.date}
                                        onChange={(event) =>
                                            setEditFields({
                                                ...editFields,
                                                date: event.target.value,
                                            })
                                        }
                                    />
                                </label>
                                <label>
                                    <span>Mulai</span>
                                    <input
                                        type="time"
                                        required
                                        value={editFields.startTime}
                                        onChange={(event) =>
                                            setEditFields({
                                                ...editFields,
                                                startTime: event.target.value,
                                            })
                                        }
                                    />
                                </label>
                                <label>
                                    <span>Selesai</span>
                                    <input
                                        type="time"
                                        required
                                        value={editFields.endTime}
                                        onChange={(event) =>
                                            setEditFields({
                                                ...editFields,
                                                endTime: event.target.value,
                                            })
                                        }
                                    />
                                </label>
                            </div>
                            <fieldset className="smart-task-planner__priority-picker">
                                <legend>Prioritas</legend>
                                <div>
                                    {priorities.map((priority) => (
                                        <button
                                            className={
                                                editFields.priority === priority
                                                    ? 'is-selected'
                                                    : undefined
                                            }
                                            type="button"
                                            aria-pressed={
                                                editFields.priority === priority
                                            }
                                            key={priority}
                                            onClick={() =>
                                                setEditFields({
                                                    ...editFields,
                                                    priority,
                                                })
                                            }
                                        >
                                            {priority}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>
                            <label>
                                <span>Catatan singkat</span>
                                <input
                                    maxLength={180}
                                    placeholder="Tambahkan catatan untuk tugas ini"
                                    value={editFields.note}
                                    onChange={(event) =>
                                        setEditFields({
                                            ...editFields,
                                            note: event.target.value,
                                        })
                                    }
                                />
                            </label>
                            <div className="smart-task-planner__dialog-actions">
                                <button
                                    type="button"
                                    className="is-secondary"
                                    onClick={() => {
                                        setEditingTask(null);
                                        setEditFields(null);
                                    }}
                                >
                                    Batal
                                </button>
                                <button type="submit">
                                    <Check aria-hidden="true" />
                                    Simpan Perubahan
                                </button>
                            </div>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog
                open={taskToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setTaskToDelete(null);
                    }
                }}
            >
                <DialogContent className="smart-task-planner__dialog smart-task-planner__delete-dialog">
                    <span className="smart-task-planner__dialog-icon is-danger">
                        <Trash2 aria-hidden="true" />
                    </span>
                    <DialogTitle>Hapus Tugas Ini?</DialogTitle>
                    <DialogDescription>
                        Tugas <strong>{taskToDelete?.title}</strong> akan
                        dihapus permanen dari daftar rencanamu hari ini.
                    </DialogDescription>
                    <div className="smart-task-planner__dialog-actions">
                        <button
                            type="button"
                            className="is-secondary"
                            onClick={() => setTaskToDelete(null)}
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            className="is-danger"
                            onClick={confirmDelete}
                        >
                            <Trash2 aria-hidden="true" />
                            Ya, Hapus
                        </button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog
                open={success !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSuccess(null);
                    }
                }}
            >
                <DialogContent
                    className={`smart-task-planner__dialog smart-task-planner__success-dialog${success?.kind === 'deleted' ? ' is-deleted' : ''}`}
                >
                    {success && (
                        <>
                            <span className="smart-task-planner__dialog-icon">
                                {success.kind === 'edited' ? (
                                    <CalendarClock aria-hidden="true" />
                                ) : success.kind === 'deleted' ? (
                                    <Trash2 aria-hidden="true" />
                                ) : (
                                    <CheckCircle2 aria-hidden="true" />
                                )}
                            </span>
                            <DialogTitle>
                                {success.kind === 'added'
                                    ? 'Tugas Berhasil Ditambahkan!'
                                    : success.kind === 'edited'
                                      ? 'Perubahan Tugas Tersimpan!'
                                      : 'Tugas Berhasil Dihapus!'}
                            </DialogTitle>
                            <DialogDescription>
                                Tugas <strong>{success.task.title}</strong>{' '}
                                {success.kind === 'added'
                                    ? 'sudah masuk ke daftar rencanamu hari ini.'
                                    : success.kind === 'edited'
                                      ? 'sudah berhasil diperbarui.'
                                      : 'sudah dihapus dan jadwalmu telah dirapikan.'}
                            </DialogDescription>
                            <div className="smart-task-planner__success-summary">
                                {success.kind === 'deleted' ? (
                                    <>
                                        <span>
                                            <ListTodo aria-hidden="true" />
                                            Sisa {success.remaining} Tugas
                                        </span>
                                        <i />
                                        <span>
                                            <CalendarClock aria-hidden="true" />
                                            Jadwal Diperbarui
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            <Clock3 aria-hidden="true" />
                                            {success.task.startTime} –{' '}
                                            {success.task.endTime}
                                        </span>
                                        <i />
                                        <span>
                                            <Zap aria-hidden="true" />
                                            Prioritas {success.task.priority}
                                        </span>
                                    </>
                                )}
                            </div>
                            <button
                                className="smart-task-planner__success-close"
                                type="button"
                                onClick={() => setSuccess(null)}
                            >
                                Tutup
                            </button>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
