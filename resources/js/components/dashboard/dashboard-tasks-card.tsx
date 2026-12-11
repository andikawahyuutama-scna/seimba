import { Check, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type TaskItem = {
    id: number;
    title: string;
    duration: string;
    done: boolean;
};

type Props = {
    totalTasks: number;
    completedTasks: number;
    latestTasks: TaskItem[];
    onAddTask: (title: string) => void;
    onToggleTask: (id: number) => void;
    busy?: boolean;
};

export default function DashboardTasksCard({
    totalTasks,
    completedTasks,
    latestTasks,
    onAddTask,
    onToggleTask,
    busy = false,
}: Props) {
    const [taskDraft, setTaskDraft] = useState('');

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const title = taskDraft.trim();
        if (!title) return;

        onAddTask(title);
        setTaskDraft('');
    };

    return (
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
                    {completedTasks}/{totalTasks} selesai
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
                            disabled={busy}
                            onChange={() => onToggleTask(task.id)}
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
                onSubmit={handleSubmit}
            >
                <input
                    aria-label="Tugas baru"
                    placeholder="Tambah tugas baru..."
                    value={taskDraft}
                    disabled={busy}
                    onChange={(event) => setTaskDraft(event.target.value)}
                />
                <button
                    type="submit"
                    aria-label="Tambah tugas"
                    disabled={busy}
                >
                    <Plus aria-hidden="true" />
                    {busy ? 'Menyimpan...' : 'Tambah'}
                </button>
            </form>
        </section>
    );
}
