import { Link } from '@inertiajs/react';
import { ArrowRight, Bell, X } from 'lucide-react';
import { formatTaskNotificationSummary } from './dashboard-data';

type Props = {
    pendingTasks: { id: number; title: string; duration: string }[];
    onDismiss: () => void;
};

export default function DashboardTaskNotice({
    pendingTasks,
    onDismiss,
}: Props) {
    if (pendingTasks.length === 0) return null;

    const preview = pendingTasks
        .slice(0, 3)
        .map((task) => `${task.title} (${task.duration})`);
    const summary = formatTaskNotificationSummary(preview);
    const remainingCount = pendingTasks.length - preview.length;

    return (
        <aside
            className="seimba-dashboard__task-notice"
            role="status"
            aria-label="Pengingat tugas hari ini"
        >
            <span className="seimba-dashboard__task-notice-icon">
                <Bell aria-hidden="true" />
            </span>
            <div className="seimba-dashboard__task-notice-copy">
                <strong>{pendingTasks.length} Tugas Terbaru</strong>
                <p>
                    {summary}
                    {remainingCount > 0 &&
                        `, dan ${remainingCount} tugas lainnya`}
                    {' menunggu Anda hari ini.'}
                </p>
            </div>
            <Link
                className="seimba-dashboard__task-notice-link"
                href="/task-planner"
            >
                Lihat Tugas
                <ArrowRight aria-hidden="true" />
            </Link>
            <button
                className="seimba-dashboard__task-notice-dismiss"
                type="button"
                aria-label="Tutup notifikasi tugas"
                onClick={onDismiss}
            >
                <X aria-hidden="true" />
            </button>
        </aside>
    );
}
