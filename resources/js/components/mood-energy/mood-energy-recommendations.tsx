import { Check, CheckCircle2 } from 'lucide-react';
import type { MoodName } from '@/components/seimba-demo-context';
import { taskIcons } from './mood-energy-constants';

type RecommendationTask = {
    id: number;
    title: string;
    category: string;
    duration: string;
    done: boolean;
    icon: keyof typeof taskIcons;
};

type Props = {
    mood: MoodName;
    energy: number;
    focus: number;
    tasks: RecommendationTask[];
    allTasksDone: boolean;
    onToggleTask: (id: number) => void;
};

export default function MoodEnergyRecommendations({
    mood,
    energy,
    focus,
    tasks,
    allTasksDone,
    onToggleTask,
}: Props) {
    return (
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
                            onClick={() => onToggleTask(task.id)}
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
                                {task.done ? 'Selesai' : task.duration}
                            </span>
                        </button>
                    );
                })}
            </div>
            {allTasksDone && (
                <p className="mood-energy__all-done" role="status">
                    <CheckCircle2 aria-hidden="true" />
                    Semua tugas hari ini selesai. Hebat!
                </p>
            )}
        </section>
    );
}
