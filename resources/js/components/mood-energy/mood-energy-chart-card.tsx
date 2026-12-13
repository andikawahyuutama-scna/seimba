const gridRows = [30, 58, 86, 114, 142];

export type MoodEnergyChartData = {
    labels: string[];
    energy: (number | null)[];
    focus: (number | null)[];
    average: number | null;
    has_data: boolean;
};

function xPositions(count: number): number[] {
    const divisor = Math.max(count - 1, 1);

    return Array.from(
        { length: count },
        (_, index) => 58 + (index * 590) / divisor,
    );
}

function yForValue(value: number): number {
    return 142 - (value - 1) * 28;
}

function buildLine(values: (number | null)[], positions: number[]): string {
    let path = '';
    let started = false;

    values.forEach((value, index) => {
        if (value === null || value === undefined) {
            started = false;
            return;
        }

        const x = positions[index] ?? 58;
        const y = yForValue(value);

        path += `${started ? 'L' : 'M'}${x} ${y} `;
        started = true;
    });

    return path.trim();
}

function buildArea(values: (number | null)[], positions: number[]): string {
    const points = values
        .map((value, index) => ({ value, index }))
        .filter(
            (point): point is { value: number; index: number } =>
                point.value !== null && point.value !== undefined,
        );

    if (points.length === 0) {
        return '';
    }

    const top = points
        .map((point) => `${positions[point.index]} ${yForValue(point.value)}`)
        .join(' L');
    const firstX = positions[points[0].index];
    const lastX = positions[points[points.length - 1].index];

    return `M${top} L${lastX} 142 L${firstX} 142 Z`;
}

export default function MoodEnergyChartCard({
    chart,
}: {
    chart: MoodEnergyChartData;
}) {
    const positions = xPositions(chart.labels.length);
    const energyLine = buildLine(chart.energy, positions);
    const focusLine = buildLine(chart.focus, positions);
    const energyArea = buildArea(chart.energy, positions);
    const averageLabel =
        chart.average !== null
            ? chart.average.toLocaleString('id-ID', {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
              })
            : '—';

    return (
        <section
            className="mood-energy__chart-card"
            aria-labelledby="trend-title"
        >
            <div className="mood-energy__chart-heading">
                <div className="mood-energy__chart-title">
                    <h2 id="trend-title">Tren Energi & Fokus (7 Hari)</h2>
                    <span>Rata-rata {averageLabel}</span>
                </div>
                <div className="mood-energy__chart-legend">
                    <span>
                        <i className="is-energy" />
                        Energi
                    </span>
                    <span>
                        <i className="is-focus" />
                        Fokus
                    </span>
                    <strong>
                        {chart.has_data
                            ? 'Data 7 hari terakhir'
                            : 'Belum ada data'}
                    </strong>
                </div>
            </div>
            <div className="mood-energy__chart">
                <svg
                    viewBox="0 0 680 170"
                    role="img"
                    aria-label="Grafik tren energi dan fokus selama tujuh hari"
                    preserveAspectRatio="none"
                >
                    {gridRows.map((y, index) => (
                        <g key={y}>
                            <line
                                x1="52"
                                x2="653"
                                y1={y}
                                y2={y}
                                className="mood-energy__chart-grid"
                            />
                            <text
                                x="31"
                                y={y + 3}
                                className="mood-energy__chart-axis"
                            >
                                {5 - index}
                            </text>
                        </g>
                    ))}
                    {energyArea && (
                        <path className="mood-energy__area" d={energyArea} />
                    )}
                    {energyLine && (
                        <path
                            className="mood-energy__line mood-energy__line--energy"
                            d={energyLine}
                        />
                    )}
                    {focusLine && (
                        <path
                            className="mood-energy__line mood-energy__line--focus"
                            d={focusLine}
                        />
                    )}
                    {chart.labels.map((label, index) => {
                        const energy = chart.energy[index];
                        const focus = chart.focus[index];
                        const x = positions[index] ?? 58;

                        return (
                            <g key={`${label}-${index}`}>
                                {energy !== null && energy !== undefined && (
                                    <circle
                                        cx={x}
                                        cy={yForValue(energy)}
                                        r="4"
                                        className="mood-energy__point mood-energy__point--energy"
                                    />
                                )}
                                {focus !== null && focus !== undefined && (
                                    <circle
                                        cx={x}
                                        cy={yForValue(focus)}
                                        r="3.5"
                                        className="mood-energy__point mood-energy__point--focus"
                                    />
                                )}
                                <text
                                    x={x}
                                    y="160"
                                    textAnchor="middle"
                                    className="mood-energy__chart-day"
                                >
                                    {label}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        </section>
    );
}
