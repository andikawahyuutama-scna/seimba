import { useState } from 'react';
import {
    formatHoursAxis,
    formatMinutes,
    type ScreenTimeSeries,
} from './screen-time-types';

const chart = {
    left: 48,
    right: 704,
    top: 28,
    bottom: 178,
};

export default function ScreenTimeTrendCard({
    series,
    limitMinutes,
}: {
    series: {
        sevenDays: ScreenTimeSeries;
        thirtyDays: ScreenTimeSeries;
    };
    limitMinutes: number;
}) {
    const [period, setPeriod] = useState<'sevenDays' | 'thirtyDays'>(
        'sevenDays',
    );
    const active = series[period];
    const maxValue = Math.max(limitMinutes, ...active.values, 1);
    const chartWidth = chart.right - chart.left;
    const chartHeight = chart.bottom - chart.top;
    const slot = chartWidth / Math.max(active.values.length, 1);
    const barWidth = Math.min(period === 'sevenDays' ? 34 : 12, slot * 0.58);
    const limitY = chart.bottom - (limitMinutes / maxValue) * chartHeight;

    const yFor = (value: number) =>
        chart.bottom - (value / maxValue) * chartHeight;

    return (
        <section className="screen-time__card screen-time__trend-card">
            <header className="screen-time__card-heading screen-time__trend-heading">
                <div>
                    <h2>Tren penggunaan layar</h2>
                    <p>
                        {period === 'sevenDays'
                            ? 'Tujuh hari terakhir'
                            : 'Tiga puluh hari terakhir'}{' '}
                        • rata-rata {formatMinutes(active.average)}
                    </p>
                </div>
                <div
                    className="screen-time__period-switch"
                    role="group"
                    aria-label="Pilih periode grafik"
                >
                    <button
                        type="button"
                        className={
                            period === 'sevenDays' ? 'is-active' : undefined
                        }
                        aria-pressed={period === 'sevenDays'}
                        onClick={() => setPeriod('sevenDays')}
                    >
                        7 hari
                    </button>
                    <button
                        type="button"
                        className={
                            period === 'thirtyDays' ? 'is-active' : undefined
                        }
                        aria-pressed={period === 'thirtyDays'}
                        onClick={() => setPeriod('thirtyDays')}
                    >
                        30 hari
                    </button>
                </div>
            </header>

            <div className="screen-time__trend-chart">
                <svg
                    viewBox="0 0 740 210"
                    role="img"
                    aria-label={`Grafik tren screen time ${period === 'sevenDays' ? 'tujuh' : 'tiga puluh'} hari terakhir`}
                    preserveAspectRatio="none"
                >
                    {[0, 1, 2, 3, 4].map((row) => {
                        const y = chart.top + (chartHeight / 4) * row;
                        const value = maxValue * (1 - row / 4);

                        return (
                            <g key={row}>
                                <line
                                    x1={chart.left}
                                    x2={chart.right}
                                    y1={y}
                                    y2={y}
                                    className="screen-time__grid-line"
                                />
                                <text
                                    x={chart.left - 12}
                                    y={y + 3}
                                    textAnchor="end"
                                    className="screen-time__axis-label"
                                >
                                    {formatHoursAxis(value)}
                                </text>
                            </g>
                        );
                    })}

                    <line
                        x1={chart.left}
                        x2={chart.right}
                        y1={limitY}
                        y2={limitY}
                        className="screen-time__limit-line"
                    />
                    <text
                        x={chart.right}
                        y={limitY - 5}
                        textAnchor="end"
                        className="screen-time__limit-label"
                    >
                        Batas {formatHoursAxis(limitMinutes)}
                    </text>

                    {active.values.map((value, index) => {
                        const x =
                            chart.left + slot * index + (slot - barWidth) / 2;
                        const height = (value / maxValue) * chartHeight;
                        const y = chart.bottom - height;
                        const showLabel =
                            period === 'sevenDays' ||
                            index % 5 === 0 ||
                            index === active.values.length - 1;

                        return (
                            <g key={`${active.dates[index]}-${index}`}>
                                <rect
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={Math.max(height, value > 0 ? 3 : 0)}
                                    rx={Math.min(barWidth / 2, 7)}
                                    className={
                                        value > limitMinutes
                                            ? 'screen-time__bar is-over'
                                            : 'screen-time__bar'
                                    }
                                >
                                    <title>
                                        {active.dates[index]}:{' '}
                                        {formatMinutes(value)}
                                    </title>
                                </rect>
                                {showLabel && (
                                    <text
                                        x={x + barWidth / 2}
                                        y={chart.bottom + 16}
                                        textAnchor="middle"
                                        className="screen-time__day-label"
                                    >
                                        {active.labels[index]}
                                    </text>
                                )}
                            </g>
                        );
                    })}

                    {!active.hasData && (
                        <text
                            x={(chart.left + chart.right) / 2}
                            y={chart.top + chartHeight / 2}
                            textAnchor="middle"
                            className="screen-time__chart-empty"
                        >
                            Belum ada catatan pada periode ini
                        </text>
                    )}
                </svg>
            </div>

            <footer className="screen-time__trend-footer">
                <span>
                    <i className="is-normal" /> Di bawah batas
                </span>
                <span>
                    <i className="is-over" /> Melewati batas
                </span>
                <strong>
                    {active.hasData
                        ? `Total ${formatMinutes(active.total)}`
                        : 'Mulai catat untuk melihat tren'}
                </strong>
            </footer>
        </section>
    );
}
