import type { MoodName } from '@/components/seimba-demo-context';
import { moods } from './mood-history-constants';

type Props = {
    filter: MoodName | 'Semua';
    filteredCount: number;
    onFilterChange: (filter: MoodName | 'Semua') => void;
};

export default function MoodHistoryFilterBar({
    filter,
    filteredCount,
    onFilterChange,
}: Props) {
    return (
        <div className="mood-history__filters">
            <div
                className="mood-history__filter-list"
                role="group"
                aria-label="Filter mood"
            >
                {(['Semua', ...moods] as const).map((item) => (
                    <button
                        type="button"
                        key={item}
                        className={filter === item ? 'is-active' : ''}
                        aria-pressed={filter === item}
                        onClick={() => onFilterChange(item)}
                    >
                        {item}
                    </button>
                ))}
            </div>
            <span aria-live="polite">Menampilkan {filteredCount} catatan</span>
        </div>
    );
}
