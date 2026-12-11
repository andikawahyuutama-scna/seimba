import { Head, router, usePage } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/smart-task-planner.css';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import type {
    PlannerCategory,
    PlannerPriority,
    PlannerTask,
} from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import {
    categoryValues,
    getInitialDeadline,
    getNewTaskFields,
    priorityValues,
    type CategoryFilter,
    type NewTaskFields,
    type SuccessState,
} from '@/components/task-planner/planner-constants';
import PlannerDeleteDialog from '@/components/task-planner/planner-delete-dialog';
import PlannerEditDialog from '@/components/task-planner/planner-edit-dialog';
import PlannerFilterBar from '@/components/task-planner/planner-filter-bar';
import PlannerSidebarPanel from '@/components/task-planner/planner-sidebar-panel';
import PlannerSuccessDialog from '@/components/task-planner/planner-success-dialog';
import PlannerTaskList from '@/components/task-planner/planner-task-list';

type TaskPlannerProps = {
    tasks: PlannerTask[];
};

export default function TaskPlanner() {
    const { tasks, errors } = usePage<TaskPlannerProps>().props;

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
    const [processing, setProcessing] = useState(false);

    const completedCount = tasks.filter((task) => task.done).length;
    const progress = tasks.length
        ? Math.round((completedCount / tasks.length) * 100)
        : 0;
    const searchQuery = search.trim().toLocaleLowerCase('id-ID');
    const firstError = Object.values(errors).find(Boolean) as string | undefined;

    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const matchesCategory =
                activeFilter === 'Semua' || task.category === activeFilter;
            const matchesSearch =
                !searchQuery ||
                `${task.title} ${task.category} ${task.priority} ${task.note}`
                    .toLocaleLowerCase('id-ID')
                    .includes(searchQuery);

            return matchesCategory && matchesSearch;
        });
    }, [activeFilter, tasks, searchQuery]);

    const toPayload = (fields: NewTaskFields) => ({
        title: fields.title,
        category: categoryValues[fields.category],
        priority: priorityValues[fields.priority],
        description: fields.note || null,
        scheduled_start_at: `${fields.date}T${fields.startTime}`,
        due_at: `${fields.date}T${fields.endTime}`,
    });

    const addTask = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const title = newTitle.trim();

        if (!title || !newDeadline) {
            return;
        }

        const fields = getNewTaskFields(
            title,
            newCategory,
            newPriority,
            newDeadline,
        );

        setProcessing(true);
        router.post('/tasks', toPayload(fields), {
            preserveScroll: true,
            onSuccess: () => {
                setNewTitle('');
                setNewCategory('Study');
                setNewPriority('Sedang');
                setNewDeadline(getInitialDeadline());
                setSuccess({
                    kind: 'added',
                    task: { ...fields, id: Date.now(), done: false },
                });
            },
            onFinish: () => setProcessing(false),
        });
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

        const currentTask = editingTask;
        const updatedFields = {
            ...editFields,
            title: editFields.title.trim(),
        };

        setProcessing(true);
        router.patch(`/tasks/${currentTask.id}`, toPayload(updatedFields), {
            preserveScroll: true,
            onSuccess: () => {
                setEditingTask(null);
                setEditFields(null);
                setSuccess({
                    kind: 'edited',
                    task: { ...currentTask, ...updatedFields },
                });
            },
            onFinish: () => setProcessing(false),
        });
    };

    const confirmDelete = () => {
        if (!taskToDelete) {
            return;
        }

        const deletedTask = taskToDelete;

        setProcessing(true);
        router.delete(`/tasks/${deletedTask.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setTaskToDelete(null);
                setSuccess({
                    kind: 'deleted',
                    task: deletedTask,
                    remaining: Math.max(tasks.length - 1, 0),
                });
            },
            onFinish: () => setProcessing(false),
        });
    };

    const toggleTask = (id: number) => {
        router.patch(
            `/tasks/${id}/toggle`,
            {},
            { preserveScroll: true },
        );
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
                            <h1>Atur Tugas & Aktivitas Harian</h1>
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
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="smart-task-planner__content">
                        {firstError && (
                            <p
                                className="text-sm text-red-600"
                                role="alert"
                            >
                                {firstError}
                            </p>
                        )}

                        <PlannerFilterBar
                            activeFilter={activeFilter}
                            onFilterChange={setActiveFilter}
                        />

                        <div className="smart-task-planner__layout">
                            <PlannerTaskList
                                tasks={filteredTasks}
                                onToggleTask={toggleTask}
                                onEditTask={openEditDialog}
                                onDeleteTask={setTaskToDelete}
                            />

                            <PlannerSidebarPanel
                                completedCount={completedCount}
                                totalCount={tasks.length}
                                progress={progress}
                                newTitle={newTitle}
                                newCategory={newCategory}
                                newPriority={newPriority}
                                newDeadline={newDeadline}
                                onTitleChange={setNewTitle}
                                onCategoryChange={setNewCategory}
                                onPriorityChange={setNewPriority}
                                onDeadlineChange={setNewDeadline}
                                onAddTask={addTask}
                                busy={processing}
                            />
                        </div>
                    </div>
                </main>
            </div>

            <PlannerEditDialog
                editFields={editFields}
                onChangeFields={setEditFields}
                onClose={() => {
                    setEditingTask(null);
                    setEditFields(null);
                }}
                onSubmit={saveEdit}
                busy={processing}
            />

            <PlannerDeleteDialog
                task={taskToDelete}
                onClose={() => setTaskToDelete(null)}
                onConfirm={confirmDelete}
            />

            <PlannerSuccessDialog
                success={success}
                onClose={() => setSuccess(null)}
            />

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
