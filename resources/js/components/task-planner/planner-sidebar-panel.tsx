import type { FormEvent } from 'react';
import type {
    PlannerCategory,
    PlannerPriority,
} from '@/components/seimba-demo-context';
import {
    categories,
    isPlannerCategory,
    isPlannerPriority,
    priorities,
} from './planner-constants';

type Props = {
    completedCount: number;
    totalCount: number;
    progress: number;
    newTitle: string;
    newCategory: PlannerCategory;
    newPriority: PlannerPriority;
    newDeadline: string;
    onTitleChange: (value: string) => void;
    onCategoryChange: (value: PlannerCategory) => void;
    onPriorityChange: (value: PlannerPriority) => void;
    onDeadlineChange: (value: string) => void;
    onAddTask: (event: FormEvent<HTMLFormElement>) => void;
};

export default function PlannerSidebarPanel({
    completedCount,
    totalCount,
    progress,
    newTitle,
    newCategory,
    newPriority,
    newDeadline,
    onTitleChange,
    onCategoryChange,
    onPriorityChange,
    onDeadlineChange,
    onAddTask,
}: Props) {
    return (
        <aside className="smart-task-planner__side-column">
            <section className="smart-task-planner__progress-card">
                <div>
                    <h2>Progres tugas</h2>
                    <span>
                        {completedCount} / {totalCount} selesai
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
                        Selesaikan tugas prioritas tinggi lebih dulu.
                    </p>
                </div>
            </section>

            <section className="smart-task-planner__add-panel">
                <h2>Tambah tugas baru</h2>
                <form onSubmit={onAddTask}>
                    <label>
                        <span>Nama tugas</span>
                        <input
                            required
                            maxLength={120}
                            placeholder="Contoh: Review materi biokimia"
                            value={newTitle}
                            onChange={(event) =>
                                onTitleChange(event.target.value)
                            }
                        />
                    </label>
                    <div className="smart-task-planner__form-row">
                        <label>
                            <span>Kategori</span>
                            <select
                                value={newCategory}
                                onChange={(event) => {
                                    if (isPlannerCategory(event.target.value)) {
                                        onCategoryChange(event.target.value);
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
                        <label>
                            <span>Prioritas</span>
                            <select
                                value={newPriority}
                                onChange={(event) => {
                                    if (isPlannerPriority(event.target.value)) {
                                        onPriorityChange(event.target.value);
                                    }
                                }}
                            >
                                {priorities.map((priority) => (
                                    <option key={priority} value={priority}>
                                        {priority}
                                    </option>
                                ))}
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
                                onDeadlineChange(event.target.value)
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
    );
}
