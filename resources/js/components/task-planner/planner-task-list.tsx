import { Check, Pencil, Trash2 } from 'lucide-react';
import type { PlannerTask } from '@/components/seimba-demo-context';
import { categoryIcons, getScheduleLabel } from './planner-constants';

type Props = {
    tasks: PlannerTask[];
    onToggleTask: (id: number) => void;
    onEditTask: (task: PlannerTask) => void;
    onDeleteTask: (task: PlannerTask) => void;
};

export default function PlannerTaskList({
    tasks,
    onToggleTask,
    onEditTask,
    onDeleteTask,
}: Props) {
    return (
        <section className="smart-task-planner__task-panel">
            <header className="smart-task-planner__panel-heading">
                <div>
                    <h2>Daftar tugas aktif</h2>
                    <p>
                        Centang untuk menandai selesai, atau ubah detail tugas
                    </p>
                </div>
                <span>{tasks.length} tugas</span>
            </header>

            {tasks.length > 0 ? (
                <ul className="smart-task-planner__task-list">
                    {tasks.map((task) => {
                        const CategoryIcon = categoryIcons[task.category];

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
                                        onChange={() => onToggleTask(task.id)}
                                    />
                                    <span>
                                        <Check aria-hidden="true" />
                                    </span>
                                </label>
                                <div className="smart-task-planner__task-details">
                                    <strong>{task.title}</strong>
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
                                        <time>{getScheduleLabel(task)}</time>
                                    </div>
                                </div>
                                <div className="smart-task-planner__task-actions">
                                    <button
                                        type="button"
                                        aria-label={`Edit ${task.title}`}
                                        title="Edit tugas"
                                        onClick={() => onEditTask(task)}
                                    >
                                        <Pencil aria-hidden="true" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Hapus ${task.title}`}
                                        title="Hapus tugas"
                                        onClick={() => onDeleteTask(task)}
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
                    Tidak ada tugas yang cocok. Coba ubah kategori atau kata
                    pencarian.
                </p>
            )}
        </section>
    );
}
