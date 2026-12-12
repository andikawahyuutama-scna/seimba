import { Link } from '@inertiajs/react';

export type ScreenTimeCategorySummary = {
    key: string;
    label: string;
    minutes: number;
};

export type DashboardScreenTime = {
    totalMinutes: number;
    limitMinutes: number;
    hasData?: boolean;
    byCategory: ScreenTimeCategorySummary[];
};

function formatMinutes(minutes: number): string {
    if (minutes <= 0) {
        return '0m';
    }

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    if (hours === 0) {
        return `${remaining}m`;
    }

    return remaining > 0 ? `${hours}j ${remaining}m` : `${hours}j`;
}

function categoryClass(key: string): string {
    if (key === 'productivity' || key === 'education') {
        return 'productive';
    }

    if (key === 'communication') {
        return 'communication';
    }

    return 'entertainment';
}

export default function DashboardScreenTimeCard({
    screenTime,
}: {
    screenTime: DashboardScreenTime;
}) {
    const denominator = Math.max(screenTime.totalMinutes, 1);

    return (
        <section
            className="seimba-dashboard__card seimba-dashboard__screen"
            id="digital-detox"
        >
            <div className="seimba-dashboard__card-heading">
                <div>
                    <h2>Ringkasan screen time</h2>
                    <p>Pemakaian layar hari ini</p>
                </div>
                <span className="seimba-dashboard__screen-change">
                    Hari ini
                </span>
            </div>
            <div className="seimba-dashboard__screen-total">
                <strong>{formatMinutes(screenTime.totalMinutes)}</strong>
                <small>Batas: {formatMinutes(screenTime.limitMinutes)}</small>
            </div>
            <Link
                href="/screen-time"
                className="seimba-dashboard__screen-detail"
            >
                Kelola screen time
            </Link>
            <div
                className="seimba-dashboard__screen-bar"
                aria-label={`Pemakaian layar ${formatMinutes(screenTime.totalMinutes)} dari batas ${formatMinutes(screenTime.limitMinutes)}`}
            >
                {screenTime.byCategory.map((category) => (
                    <i
                        key={category.key}
                        className={categoryClass(category.key)}
                        style={{
                            width: `${Math.round((category.minutes / denominator) * 100)}%`,
                        }}
                    />
                ))}
            </div>
            <div className="seimba-dashboard__screen-legend">
                {screenTime.byCategory.length > 0 ? (
                    screenTime.byCategory.map((category) => (
                        <span key={category.key}>
                            <i className={categoryClass(category.key)} />
                            {category.label}{' '}
                            <strong>{formatMinutes(category.minutes)}</strong>
                        </span>
                    ))
                ) : (
                    <span>Belum ada data screen time hari ini.</span>
                )}
            </div>
        </section>
    );
}
