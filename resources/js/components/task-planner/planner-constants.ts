import {
    Activity,
    BookOpen,
    BriefcaseBusiness,
    Dumbbell,
    Leaf,
    UserRound,
    type LucideIcon,
} from 'lucide-react';
import type {
    PlannerCategory,
    PlannerPriority,
    PlannerTask,
} from '@/components/seimba-demo-context';

export const categories = [
    'Study',
    'Work',
    'Personal',
    'Exercise',
    'Rest',
    'Other',
] as const satisfies readonly PlannerCategory[];

export const priorities = ['Rendah', 'Sedang', 'Tinggi'] as const;
export type CategoryFilter = 'Semua' | PlannerCategory;

export const categoryValues: Record<PlannerCategory, string> = {
    Study: 'study',
    Work: 'work',
    Personal: 'personal',
    Exercise: 'exercise',
    Rest: 'rest',
    Other: 'other',
};

export const priorityValues: Record<
    PlannerPriority,
    'low' | 'medium' | 'high'
> = {
    Rendah: 'low',
    Sedang: 'medium',
    Tinggi: 'high',
};

export const categoryIcons: Record<PlannerCategory, LucideIcon> = {
    Study: BookOpen,
    Work: BriefcaseBusiness,
    Personal: UserRound,
    Exercise: Dumbbell,
    Rest: Leaf,
    Other: Activity,
};

export type NewTaskFields = Omit<PlannerTask, 'id' | 'done'>;

export type SuccessState = {
    kind: 'added' | 'edited' | 'deleted';
    task: PlannerTask;
    remaining?: number;
};

export function getLocalDate(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export function getInitialDeadline() {
    const date = new Date();
    date.setHours(16, 0, 0, 0);

    return `${getLocalDate(date)}T16:00`;
}

export function isPlannerCategory(value: string): value is PlannerCategory {
    return categories.some((category) => category === value);
}

export function isPlannerPriority(value: string): value is PlannerPriority {
    return priorities.some((priority) => priority === value);
}

export function getNewTaskFields(
    title: string,
    category: PlannerCategory,
    priority: PlannerPriority,
    deadlineValue: string,
): NewTaskFields {
    const deadline = new Date(deadlineValue);
    const dayStart = new Date(
        deadline.getFullYear(),
        deadline.getMonth(),
        deadline.getDate(),
        0,
        0,
        0,
        0,
    );
    const calculatedStart = new Date(deadline.getTime() - 60 * 60 * 1000);
    // Keep the start on the same local date as the deadline so the payload
    // never produces scheduled_start_at > due_at for early-morning deadlines.
    const start = calculatedStart < dayStart ? dayStart : calculatedStart;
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

export function getScheduleLabel(task: PlannerTask) {
    const label =
        task.date === getLocalDate(new Date())
            ? 'Hari ini'
            : new Intl.DateTimeFormat('id-ID', {
                  day: 'numeric',
                  month: 'short',
              }).format(new Date(`${task.date}T00:00:00`));

    return `${label}, ${task.endTime.replace(':', '.')}`;
}
