import { chartDays } from './mood-energy-constants';

const gridRows = [30, 58, 86, 114, 142];
const chartPoints = [
    { x: 58, energyY: 58, focusY: 58 },
    { x: 158, energyY: 86, focusY: 58 },
    { x: 258, energyY: 30, focusY: 58 },
    { x: 358, energyY: 114, focusY: 86 },
    { x: 458, energyY: 58, focusY: 86 },
    { x: 558, energyY: 58, focusY: 58 },
    { x: 648, energyY: 58, focusY: 58 },
];

export default function MoodEnergyChartCard() {
    return (
        <section
            className="mood-energy__chart-card"
            aria-labelledby="trend-title"
        >
            <div className="mood-energy__chart-heading">
                <div className="mood-energy__chart-title">
                    <h2 id="trend-title">Tren Energi & Fokus (7 Hari)</h2>
                    <span>Rata-rata 3,8</span>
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
                    <strong>+35% tugas saat E+4</strong>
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
                    <path
                        className="mood-energy__area"
                        d="M58 58 C94 58 112 86 158 86 S218 30 258 30 S315 114 358 114 S419 58 458 58 S524 58 558 58 S618 58 648 58 L648 142 L58 142 Z"
                    />
                    <path
                        className="mood-energy__line mood-energy__line--energy"
                        d="M58 58 C94 58 112 86 158 86 S218 30 258 30 S315 114 358 114 S419 58 458 58 S524 58 558 58 S618 58 648 58"
                    />
                    <path
                        className="mood-energy__line mood-energy__line--focus"
                        d="M58 58 C95 58 119 58 158 58 S218 58 258 58 S319 86 358 86 S420 86 458 86 S522 58 558 58 S615 58 648 58"
                    />
                    {chartPoints.map(({ x, energyY, focusY }, index) => (
                        <g key={x}>
                            <circle
                                cx={x}
                                cy={energyY}
                                r="4"
                                className="mood-energy__point mood-energy__point--energy"
                            />
                            <circle
                                cx={x}
                                cy={focusY}
                                r="3.5"
                                className="mood-energy__point mood-energy__point--focus"
                            />
                            <text
                                x={x}
                                y="160"
                                textAnchor="middle"
                                className="mood-energy__chart-day"
                            >
                                {chartDays[index]}
                            </text>
                        </g>
                    ))}
                </svg>
            </div>
        </section>
    );
}
