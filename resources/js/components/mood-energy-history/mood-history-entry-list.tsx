import { ArrowRight } from 'lucide-react';
import type { MoodName } from '@/components/seimba-demo-context';
import { moodIcons } from './mood-history-constants';

export type ReflectionHistoryItem = {
    id: number;
    mood: MoodName;
    energy: number;
    focus: number;
    note: string;
    dateLabel: string;
    timeLabel: string;
    timestamp: number;
};

type Props = {
    reflections: ReflectionHistoryItem[];
    selectedId: number | undefined;
    onSelect: (id: number) => void;
};

export default function MoodHistoryEntryList({
    reflections,
    selectedId,
    onSelect,
}: Props) {
    return (
        <section
            className="mood-history__list"
            aria-label="Daftar riwayat refleksi"
        >
            {reflections.length > 0 ? (
                reflections.map((reflection) => {
                    const Icon = moodIcons[reflection.mood];

                    return (
                        <button
                            type="button"
                            className={`mood-history__entry${selectedId === reflection.id ? ' is-selected' : ''}`}
                            key={reflection.id}
                            aria-pressed={selectedId === reflection.id}
                            onClick={() => onSelect(reflection.id)}
                        >
                            <span className="mood-history__entry-icon">
                                <Icon aria-hidden="true" />
                            </span>
                            <span className="mood-history__entry-body">
                                <span className="mood-history__entry-title">
                                    <strong>{reflection.dateLabel}</strong>
                                    <small>{reflection.timeLabel}</small>
                                </span>
                                <span className="mood-history__entry-badges">
                                    <span>{reflection.mood}</span>
                                    <span>+10 Poin</span>
                                </span>
                                <span className="mood-history__entry-note">
                                    {reflection.note}
                                </span>
                                <span className="mood-history__entry-footer">
                                    Energi: {reflection.energy}/5
                                    <span>Fokus: {reflection.focus}/5</span>
                                    Detail catatan
                                    <ArrowRight aria-hidden="true" />
                                </span>
                            </span>
                        </button>
                    );
                })
            ) : (
                <p className="mood-history__empty">
                    Belum ada catatan yang cocok dengan pencarian atau filter
                    ini.
                </p>
            )}
        </section>
    );
}
