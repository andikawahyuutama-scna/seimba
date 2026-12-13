import {
    formatInsightMinutes,
    type InsightScreenTimeSummary,
    type ProductivitySeriesPoint,
    type ProductivitySummary,
    type ScreenTimeSeriesPoint,
} from './insight-types';

type Props = {
    screenTime: {
        series: ScreenTimeSeriesPoint[];
        summary: InsightScreenTimeSummary;
    };
    productivity: {
        series: ProductivitySeriesPoint[];
        summary: ProductivitySummary;
    };
};

const LINE_VIEWBOX_WIDTH = 700;
const LINE_VIEWBOX_HEIGHT = 190;
const LINE_LEFT = 48;
const LINE_RIGHT = 664;
const LINE_TOP = 38;
const LINE_BOTTOM = 142;
const LINE_GRID_ROWS = [38, 64, 90, 116, 142];

const BAR_VIEWBOX_WIDTH = 600;
const BAR_VIEWBOX_HEIGHT = 190;
const BAR_LEFT = 30;
const BAR_RIGHT = 580;
const BAR_TOP = 37;
const BAR_BASELINE = 137;
const BAR_GRID_ROWS = [34, 65, 96, 127];

function labelStep(count: number): number {
    return Math.max(1, Math.ceil(count / 7));
}

type ScreenTimePoint = {
    x: number;
    y: number;
    index: number;
    point: ScreenTimeSeriesPoint;
};

function screenTimePoints(
    series: ScreenTimeSeriesPoint[],
    maxHours: number,
): ScreenTimePoint[] {
    const count = series.length;

    if (count === 0) {
        return [];
    }

    return series
        .map((point, index) => {
            if (point.minutes === null) {
                return null;
            }

            const x =
                count === 1
                    ? (LINE_LEFT + LINE_RIGHT) / 2
                    : LINE_LEFT +
                      (index / (count - 1)) * (LINE_RIGHT - LINE_LEFT);
            const hours = point.minutes / 60;
            const y =
                LINE_BOTTOM -
                (Math.min(hours, maxHours) / maxHours) *
                    (LINE_BOTTOM - LINE_TOP);

            return { x, y, index, point };
        })
        .filter((point): point is ScreenTimePoint => point !== null);
}

/**
 * Split tracked days into runs of adjacent dates so the chart never draws a
 * line across days without data.
 */
function lineSegments(points: ScreenTimePoint[]): ScreenTimePoint[][] {
    const segments: ScreenTimePoint[][] = [];

    for (const point of points) {
        const current = segments[segments.length - 1];
        const previous = current?.[current.length - 1];

        if (current === undefined || previous === undefined) {
            segments.push([point]);
            continue;
        }

        if (point.index === previous.index + 1) {
            current.push(point);
            continue;
        }

        segments.push([point]);
    }

    return segments;
}

export default function InsightChartsGrid({ screenTime, productivity }: Props) {
    const screenSeries = screenTime.series;
    const trackedMinutes = screenSeries
        .map((point) => point.minutes)
        .filter((minutes): minutes is number => minutes !== null);
    const maxHours = Math.max(
        6,
        Math.ceil(screenTime.summary.limitMinutes / 60),
        ...trackedMinutes.map((minutes) => Math.ceil(minutes / 60)),
    );
    const points = screenTimePoints(screenSeries, maxHours);
    const segments = lineSegments(points);
    const paths = segments.map((segment) =>
        segment
            .map(
                (point, index) =>
                    `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`,
            )
            .join(' '),
    );
    const singleSegment = segments.length === 1 ? segments[0] : null;
    const areaPath =
        singleSegment !== null && singleSegment.length > 1
            ? `${paths[0]} L ${singleSegment[singleSegment.length - 1].x.toFixed(1)} ${LINE_BOTTOM} L ${singleSegment[0].x.toFixed(1)} ${LINE_BOTTOM} Z`
            : '';
    const lineStep = labelStep(screenSeries.length);
    const lineLabels = LINE_GRID_ROWS.map((_, index) =>
        Math.round(maxHours * (1 - index / (LINE_GRID_ROWS.length - 1))),
    );
    const hasScreenTimeData =
        screenTime.summary.trackedDays > 0 && points.length > 0;

    const productivitySeries = productivity.series;
    const barValues = productivitySeries.map((point) => point.completedTasks);
    const maxBarValue = Math.max(1, ...barValues);
    const barSlot =
        (BAR_RIGHT - BAR_LEFT) / Math.max(1, productivitySeries.length);
    const barWidth = Math.min(34, Math.max(4, barSlot * 0.62));
    const barStep = labelStep(productivitySeries.length);
    const hasProductivityData = productivity.summary.completedTasks > 0;

    return (
        <div className="personal-insight__charts">
            <section className="personal-insight__card personal-insight__chart-card">
                <header className="personal-insight__card-heading">
                    <div>
                        <h2>Tren Screen Time</h2>
                        <p>
                            Durasi layar harian (batas{' '}
                            {formatInsightMinutes(
                                screenTime.summary.limitMinutes,
                            )}
                            )
                        </p>
                    </div>
                    <span>Grafik Garis</span>
                </header>
                <div className="personal-insight__line-chart">
                    {hasScreenTimeData ? (
                        <svg
                            viewBox={`0 0 ${LINE_VIEWBOX_WIDTH} ${LINE_VIEWBOX_HEIGHT}`}
                            role="img"
                            aria-label="Tren screen time pada rentang terpilih"
                            preserveAspectRatio="none"
                        >
                            {LINE_GRID_ROWS.map((y, index) => (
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
                                        {lineLabels[index]}
                                    </text>
                                </g>
                            ))}
                            {areaPath !== '' && (
                                <path
                                    d={areaPath}
                                    className="personal-insight__line-area"
                                />
                            )}
                            {paths.map((path) => (
                                <path
                                    key={path}
                                    d={path}
                                    className="personal-insight__line-path"
                                />
                            ))}
                            {points.map(({ x, y, point }, index) => {
                                const originalIndex = screenSeries.findIndex(
                                    (item) => item.date === point.date,
                                );

                                return (
                                    <g key={point.date}>
                                        <circle
                                            cx={x}
                                            cy={y}
                                            r="4"
                                            className="personal-insight__line-point"
                                        />
                                        {(originalIndex % lineStep === 0 ||
                                            index === points.length - 1) && (
                                            <text
                                                x={x}
                                                y="174"
                                                textAnchor="middle"
                                                className="personal-insight__day-label"
                                            >
                                                {point.label}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    ) : (
                        <div className="personal-insight__chart-empty">
                            <p>
                                Belum ada data screen time pada rentang ini.
                                Tambahkan catatan screen time untuk melihat
                                tren.
                            </p>
                        </div>
                    )}
                </div>
            </section>

            <section className="personal-insight__card personal-insight__chart-card">
                <header className="personal-insight__card-heading">
                    <div>
                        <h2>Aktivitas & Tugas Selesai</h2>
                        <p>Tugas selesai per hari</p>
                    </div>
                    <span className="is-sand">Grafik Batang</span>
                </header>
                <div className="personal-insight__bar-chart">
                    {hasProductivityData ? (
                        <svg
                            viewBox={`0 0 ${BAR_VIEWBOX_WIDTH} ${BAR_VIEWBOX_HEIGHT}`}
                            role="img"
                            aria-label="Grafik tugas selesai pada rentang terpilih"
                            preserveAspectRatio="none"
                        >
                            {BAR_GRID_ROWS.map((y, index) => (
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
                                        {Math.round(
                                            maxBarValue -
                                                (maxBarValue / 3) * index,
                                        )}
                                    </text>
                                </g>
                            ))}
                            {productivitySeries.map((point, index) => {
                                const height =
                                    point.completedTasks === 0
                                        ? 0
                                        : Math.max(
                                              2,
                                              (point.completedTasks /
                                                  maxBarValue) *
                                                  (BAR_BASELINE - BAR_TOP),
                                          );
                                const x =
                                    BAR_LEFT +
                                    index * barSlot +
                                    (barSlot - barWidth) / 2;

                                return (
                                    <g key={point.date}>
                                        {point.completedTasks > 0 &&
                                            productivitySeries.length <= 14 && (
                                                <text
                                                    x={x + barWidth / 2}
                                                    y={
                                                        BAR_BASELINE -
                                                        height -
                                                        7
                                                    }
                                                    textAnchor="middle"
                                                    className="personal-insight__bar-value"
                                                >
                                                    {point.completedTasks}
                                                </text>
                                            )}
                                        <rect
                                            x={x}
                                            y={BAR_BASELINE - height}
                                            width={barWidth}
                                            height={height}
                                            rx="12"
                                            className={
                                                index % 3 === 1
                                                    ? 'personal-insight__bar is-dark'
                                                    : 'personal-insight__bar'
                                            }
                                        />
                                        {(index % barStep === 0 ||
                                            index ===
                                                productivitySeries.length -
                                                    1) && (
                                            <text
                                                x={x + barWidth / 2}
                                                y="164"
                                                textAnchor="middle"
                                                className="personal-insight__day-label"
                                            >
                                                {point.label}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    ) : (
                        <div className="personal-insight__chart-empty">
                            <p>
                                Belum ada tugas selesai pada rentang ini.
                                Selesaikan satu tugas untuk melihat grafiknya.
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
