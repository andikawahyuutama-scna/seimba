import { categories, type CategoryFilter } from './planner-constants';

type Props = {
    activeFilter: CategoryFilter;
    onFilterChange: (filter: CategoryFilter) => void;
};

export default function PlannerFilterBar({
    activeFilter,
    onFilterChange,
}: Props) {
    return (
        <div
            className="smart-task-planner__filters"
            role="group"
            aria-label="Filter kategori tugas"
        >
            {(['Semua', ...categories] as const).map((category) => (
                <button
                    type="button"
                    className={
                        activeFilter === category ? 'is-active' : undefined
                    }
                    aria-pressed={activeFilter === category}
                    key={category}
                    onClick={() => onFilterChange(category)}
                >
                    {category}
                </button>
            ))}
        </div>
    );
}
