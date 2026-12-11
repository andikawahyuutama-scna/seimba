import {
    activityValues,
    chartX,
    getScreenTimeY,
    screenTimeHours,
    weekDays,
} from './insight-constants';

type Props = {
    linePath: string;
    areaPath: string;
};

const lineGridRows = [38, 64, 90, 116, 142];
const barGridRows = [34, 65, 96, 127];

export default function InsightChartsGrid({ linePath, areaPath }: Props) {
    return (
        <div className="personal-insight__charts">
            <section className="personal-insight__card personal-insight__chart-card">
                <header className="personal-insight__card-heading">
                    <div>
                        <h2>Tren Screen Time</h2>
                        <p>Durasi layar harian (batas target 6j)</p>
                    </div>
                    <span>Grafik Garis</span>
                </header>
                <div className="personal-insight__line-chart">
                    <svg
                        viewBox="0 0 700 190"
                        role="img"
                        aria-label="Tren screen time selama tujuh hari"
                        preserveAspectRatio="none"
                    >
                        {lineGridRows.map((y, index) => (
                            <g key={y}>
                                <line
                                    x1="48"
                                    x2="664"
                                    y1={y}
                                    y2={y}
                                    className="personal-insight__grid-line"
                                />
                                <text
                                    x="28"
                                    y={y + 3}
                                    className="personal-insight__axis-label"
                                >
                                    {6 - index}
                                </text>
                            </g>
                        ))}
                        <path
                            d={areaPath}
                            className="personal-insight__line-area"
                        />
                        <path
                            d={linePath}
                            className="personal-insight__line-path"
                        />
                        {screenTimeHours.map((value, index) => (
                            <g key={weekDays[index]}>
                                <circle
                                    cx={chartX[index]}
                                    cy={getScreenTimeY(value)}
                                    r="4"
                                    className="personal-insight__line-point"
                                />
                                <text
                                    x={chartX[index]}
                                    y="174"
                                    textAnchor="middle"
                                    className="personal-insight__day-label"
                                >
                                    {weekDays[index]}
                                </text>
                            </g>
                        ))}
                    </svg>
                </div>
            </section>

            <section className="personal-insight__card personal-insight__chart-card">
                <header className="personal-insight__card-heading">
                    <div>
                        <h2>Aktivitas & Tugas Selesai</h2>
                        <p>Perbandingan aktivitas harian dan mingguan</p>
                    </div>
                    <span className="is-sand">Grafik Batang</span>
                </header>
                <div className="personal-insight__bar-chart">
                    <svg
                        viewBox="0 0 600 190"
                        role="img"
                        aria-label="Grafik aktivitas dan tugas selesai selama tujuh hari"
                        preserveAspectRatio="none"
                    >
                        {barGridRows.map((y, index) => (
                            <g key={y}>
                                <line
                                    x1="30"
                                    x2="580"
                                    y1={y}
                                    y2={y}
                                    className="personal-insight__grid-line"
                                />
                                <text
                                    x="17"
                                    y={y + 3}
                                    className="personal-insight__axis-label"
                                >
                                    {6 - index * 2}
                                </text>
                            </g>
                        ))}
                        {activityValues.map((value, index) => {
                            const x = 58 + index * 78;
                            const height = value * 18;

                            return (
                                <g key={weekDays[index]}>
                                    <text
                                        x={x + 17}
                                        y={137 - height - 7}
                                        textAnchor="middle"
                                        className="personal-insight__bar-value"
                                    >
                                        {value}
                                    </text>
                                    <rect
                                        x={x}
                                        y={137 - height}
                                        width="34"
                                        height={height}
                                        rx="12"
                                        className={
                                            index % 3 === 1
                                                ? 'personal-insight__bar is-dark'
                                                : 'personal-insight__bar'
                                        }
                                    />
                                    <text
                                        x={x + 17}
                                        y="164"
                                        textAnchor="middle"
                                        className="personal-insight__day-label"
                                    >
                                        {weekDays[index]}
                                    </text>
                                </g>
                            );
                        })}
                    </svg>
                </div>
            </section>
        </div>
    );
}
