import { Head } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/smart-task-planner.css';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import {
    useSeimbaDemoTasks,
    type PlannerCategory,
    type PlannerPriority,
    type PlannerTask,
} from '@/components/seimba-demo-context';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import {
    getInitialDeadline,
    getNewTaskFields,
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

export default function TaskPlanner() {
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
                        <PlannerFilterBar
                            activeFilter={activeFilter}
                            onFilterChange={setActiveFilter}
                        />

                        <div className="smart-task-planner__layout">
                            <PlannerTaskList
                                tasks={filteredTasks}
                                onToggleTask={togglePlannerTask}
                                onEditTask={openEditDialog}
                                onDeleteTask={setTaskToDelete}
                            />

                            <PlannerSidebarPanel
                                completedCount={completedCount}
                                totalCount={plannerTasks.length}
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
