import { Clock3, Gauge, TrendingUp, CalendarRange } from 'lucide-react';
import {
    formatChange,
    formatMinutes,
    type ScreenTimeSummary,
} from './screen-time-types';

export default function ScreenTimeSummaryGrid({
    summary,
}: {
    summary: ScreenTimeSummary;
}) {
    const cards = [
        {
            key: 'today',
            icon: Clock3,
            label: 'Screen time hari ini',
            value: formatMinutes(summary.todayMinutes),
            note: summary.overLimit
                ? `Melewati batas ${formatMinutes(summary.todayMinutes - summary.limitMinutes)}`
                : `Sisa ${formatMinutes(summary.remainingMinutes)} dari batas ${formatMinutes(summary.limitMinutes)}`,
            tone: summary.overLimit ? 'is-alert' : 'is-good',
        },
        {
            key: 'change',
            icon: Gauge,
            label: 'Perubahan harian',
            value: formatChange(summary.todayChangePercent),
            note:
                summary.todayChangePercent === null
                    ? 'Belum ada pembanding kemarin'
                    : `Kemarin ${formatMinutes(summary.yesterdayMinutes)}`,
            tone:
                summary.todayChangePercent !== null &&
                summary.todayChangePercent > 0
                    ? 'is-alert'
                    : 'is-good',
        },
        {
            key: 'average7',
            icon: TrendingUp,
            label: 'Rata-rata 7 hari',
            value: formatMinutes(summary.average7),
            note: `${summary.trackedDays7} hari tercatat`,
            tone: 'is-neutral',
        },
        {
            key: 'average30',
            icon: CalendarRange,
            label: 'Rata-rata 30 hari',
            value: formatMinutes(summary.average30),
            note:
                summary.weekChangePercent === null
                    ? `${summary.trackedDays30} hari tercatat`
                    : `${formatChange(summary.weekChangePercent)} dibanding minggu lalu`,
            tone: 'is-neutral',
        },
    ];

    return (
        <section
            className="screen-time__summary-grid"
            aria-label="Ringkasan screen time"
        >
            {cards.map(({ key, icon: Icon, label, value, note, tone }) => (
                <article
                    className={`screen-time__summary-card ${tone}`}
                    key={key}
                >
                    <span className="screen-time__summary-icon">
                        <Icon aria-hidden="true" />
                    </span>
                    <div>
                        <span>{label}</span>
                        <strong>{value}</strong>
                        <small>{note}</small>
                    </div>
                </article>
            ))}
        </section>
    );
}
