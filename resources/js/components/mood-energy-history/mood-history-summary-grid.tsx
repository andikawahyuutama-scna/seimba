import { Activity, BookOpen, Leaf } from 'lucide-react';

type Props = {
    totalReflections: number;
    uniqueDays: number;
    dominantMoodLabel: string;
    dominantMoodPercent: number;
    averageEnergy: string;
    averageFocus: string;
};

export default function MoodHistorySummaryGrid({
    totalReflections,
    uniqueDays,
    dominantMoodLabel,
    dominantMoodPercent,
    averageEnergy,
    averageFocus,
}: Props) {
    return (
        <section
            className="mood-history__summary"
            aria-label="Ringkasan refleksi"
        >
            <article>
                <span>Total Refleksi</span>
                <strong>{totalReflections} Catatan</strong>
                <small>{uniqueDays} hari tercatat</small>
                <i>
                    <BookOpen aria-hidden="true" />
                </i>
            </article>
            <article>
                <span>Mood Dominan</span>
                <strong>{dominantMoodLabel}</strong>
                <small>{dominantMoodPercent}% dari catatan bulan ini</small>
                <i>
                    <Leaf aria-hidden="true" />
                </i>
            </article>
            <article>
                <span>Rata-rata Energi & Fokus</span>
                <strong>{averageEnergy} / 5</strong>
                <small>{averageFocus} / 5 fokus • Stabil 7 hari terakhir</small>
                <i>
                    <Activity aria-hidden="true" />
                </i>
            </article>
        </section>
    );
}
