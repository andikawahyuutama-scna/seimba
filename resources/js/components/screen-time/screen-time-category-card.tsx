import { Layers3 } from 'lucide-react';
import { useState } from 'react';
import {
    categoryColor,
    formatMinutes,
    type ScreenTimeCategorySummary,
    type ScreenTimePeriod,
} from './screen-time-types';

const periods: { key: ScreenTimePeriod; label: string }[] = [
    { key: 'today', label: 'Hari ini' },
    { key: 'sevenDays', label: '7 hari' },
    { key: 'thirtyDays', label: '30 hari' },
];

export default function ScreenTimeCategoryCard({
    categories,
}: {
    categories: {
        today: ScreenTimeCategorySummary[];
        sevenDays: ScreenTimeCategorySummary[];
        thirtyDays: ScreenTimeCategorySummary[];
    };
}) {
    const [period, setPeriod] = useState<ScreenTimePeriod>('sevenDays');
    const active = categories[period];
    const total = active.reduce((sum, category) => sum + category.minutes, 0);
    const topCategory = active[0];

    return (
        <section className="screen-time__card screen-time__category-card">
            <header className="screen-time__card-heading">
                <div>
                    <h2>Breakdown kategori</h2>
                    <p>
                        {total > 0
                            ? `${formatMinutes(total)} tercatat`
                            : 'Belum ada rincian aplikasi'}
                    </p>
                </div>
                <span className="screen-time__heading-icon">
                    <Layers3 aria-hidden="true" />
                </span>
            </header>

            <div
                className="screen-time__period-switch is-compact"
                role="group"
                aria-label="Pilih periode kategori"
            >
                {periods.map((option) => (
                    <button
                        type="button"
                        key={option.key}
                        className={
                            period === option.key ? 'is-active' : undefined
                        }
                        aria-pressed={period === option.key}
                        onClick={() => setPeriod(option.key)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            {active.length > 0 ? (
                <>
                    <div className="screen-time__category-list">
                        {active.map((category) => (
                            <div
                                className="screen-time__category-row"
                                key={category.key}
                            >
                                <div>
                                    <span
                                        className="screen-time__category-dot"
                                        style={{
                                            background: categoryColor(
                                                category.key,
                                            ),
                                        }}
                                    />
                                    <strong>{category.label}</strong>
                                    <small>
                                        {formatMinutes(category.minutes)}
                                    </small>
                                </div>
                                <div className="screen-time__category-track">
                                    <i
                                        style={{
                                            width: `${Math.min(100, category.percent)}%`,
                                            background: categoryColor(
                                                category.key,
                                            ),
                                        }}
                                    />
                                </div>
                                <span>{category.percent}%</span>
                            </div>
                        ))}
                    </div>
                    {topCategory && (
                        <p className="screen-time__category-note">
                            Kategori paling dominan:{' '}
                            <strong>{topCategory.label}</strong> (
                            {topCategory.percent}%).
                        </p>
                    )}
                </>
            ) : (
                <div className="screen-time__empty-state is-compact">
                    <Layers3 aria-hidden="true" />
                    <p>
                        Tambahkan penggunaan aplikasi agar kategori bisa
                        dianalisis.
                    </p>
                </div>
            )}
        </section>
    );
}
