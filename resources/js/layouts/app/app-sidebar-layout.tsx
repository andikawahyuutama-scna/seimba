import { Link, router, usePage } from '@inertiajs/react';
import { Bell, CheckCircle2, ClockAlert, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import type { AppLayoutProps } from '@/types';

type LayoutTaskItem = {
    id: number;
    title: string;
    category?: string | null;
    duration?: string;
    done?: boolean;
    due_at?: string | null;
    deadline?: string | null;
    scheduled_at?: string | null;
};

type FlashToast = {
    type?: 'success' | 'info' | 'warning' | 'error';
    message?: string;
};

function getTaskTimeValue(task: LayoutTaskItem): Date | null {
    const raw = task.due_at ?? task.deadline ?? task.scheduled_at ?? null;
    if (!raw) {
        return null;
    }

    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatClock(date: Date): string {
    return date.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    const page = usePage();
    const pageProps = page.props as unknown as {
        pendingTasks?: LayoutTaskItem[];
        flash?: { toast?: FlashToast };
    };

    const toast = pageProps.flash?.toast;
    const [dismissedToast, setDismissedToast] = useState<string | null>(null);
    const [dismissedNotice, setDismissedNotice] = useState(false);
    const [customTime, setCustomTime] = useState('');
    const [reschedulingId, setReschedulingId] = useState<number | null>(null);

    useEffect(() => {
        if (toast?.message) {
            setDismissedToast(null);
        }
    }, [toast?.message]);

    const activeTasks = useMemo(() => {
        const list = pageProps.pendingTasks ?? [];
        return list.filter((task) => !task.done);
    }, [pageProps.pendingTasks]);

    const overdueTask = useMemo(() => {
        const now = new Date();
        for (const task of activeTasks) {
            const scheduled = getTaskTimeValue(task);
            if (scheduled && now.getTime() > scheduled.getTime()) {
                return { task, scheduled };
            }
        }
        return null;
    }, [activeTasks]);

    const extendMinutes = (task: LayoutTaskItem, minutes: number) => {
        const base = getTaskTimeValue(task) ?? new Date();
        const anchor = base.getTime() < Date.now() ? new Date() : base;
        const nextDate = new Date(anchor.getTime() + minutes * 60_000);

        setReschedulingId(task.id);
        router.patch(
            `/tasks/${task.id}`,
            {
                due_at: nextDate.toISOString(),
                deadline: nextDate.toISOString(),
                scheduled_at: nextDate.toISOString(),
            },
            {
                preserveScroll: true,
                onFinish: () => setReschedulingId(null),
            },
        );
    };

    const applyCustomTime = (task: LayoutTaskItem) => {
        if (!customTime) {
            return;
        }

        const [hoursStr, minsStr] = customTime.split(':');
        const hours = Number(hoursStr);
        const mins = Number(minsStr);
        if (Number.isNaN(hours) || Number.isNaN(mins)) {
            return;
        }

        const nextDate = new Date();
        nextDate.setHours(hours, mins, 0, 0);
        if (nextDate.getTime() <= Date.now()) {
            nextDate.setDate(nextDate.getDate() + 1);
        }

        setReschedulingId(task.id);
        router.patch(
            `/tasks/${task.id}`,
            {
                due_at: nextDate.toISOString(),
                deadline: nextDate.toISOString(),
                scheduled_at: nextDate.toISOString(),
            },
            {
                preserveScroll: true,
                onFinish: () => {
                    setReschedulingId(null);
                    setCustomTime('');
                },
            },
        );
    };

    const showToast =
        Boolean(toast?.message) && dismissedToast !== toast?.message;
    const showPopup =
        !dismissedNotice && (overdueTask !== null || activeTasks.length > 0);
    const primaryTask = overdueTask?.task ?? activeTasks[0] ?? null;
    const isOverdue = overdueTask !== null;

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <AppSidebarHeader breadcrumbs={breadcrumbs} />

                {(showToast || showPopup) && (
                    <aside
                        aria-label="Pop-up notifikasi"
                        style={{
                            position: 'fixed',
                            top: '16px',
                            right: '20px',
                            zIndex: 60,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                            width: 'min(390px, calc(100% - 32px))',
                        }}
                    >
                        {showToast && toast?.message && (
                            <div
                                role="status"
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '10px',
                                    padding: '12px 14px',
                                    borderRadius: '14px',
                                    background: '#202a27',
                                    color: '#ffffff',
                                    boxShadow:
                                        '0 10px 24px rgba(32, 42, 39, 0.2)',
                                    fontSize: '12px',
                                }}
                            >
                                <span
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    <CheckCircle2
                                        size={16}
                                        aria-hidden="true"
                                    />
                                    <span>{toast.message}</span>
                                </span>
                                <button
                                    type="button"
                                    aria-label="Tutup notifikasi"
                                    onClick={() =>
                                        setDismissedToast(toast.message ?? null)
                                    }
                                    style={{
                                        background: 'transparent',
                                        border: 0,
                                        color: 'inherit',
                                        cursor: 'pointer',
                                        padding: '2px',
                                    }}
                                >
                                    <X size={15} aria-hidden="true" />
                                </button>
                            </div>
                        )}

                        {showPopup && primaryTask && (
                            <div
                                role="alert"
                                style={{
                                    padding: '14px 16px',
                                    borderRadius: '16px',
                                    background: isOverdue
                                        ? '#fee2e2'
                                        : '#eef4e6',
                                    border: isOverdue
                                        ? '1.5px solid #dc2626'
                                        : '1px solid #c8d9b2',
                                    color: isOverdue ? '#7f1d1d' : '#202a27',
                                    boxShadow: isOverdue
                                        ? '0 10px 24px rgba(220, 38, 38, 0.16)'
                                        : '0 10px 24px rgba(32, 42, 39, 0.12)',
                                    fontSize: '12px',
                                }}
                            >
                                <div
                                    style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        gap: '10px',
                                    }}
                                >
                                    <div
                                        style={{
                                            display: 'flex',
                                            gap: '9px',
                                            alignItems: 'flex-start',
                                        }}
                                    >
                                        {isOverdue ? (
                                            <ClockAlert
                                                size={18}
                                                style={{
                                                    marginTop: '2px',
                                                    flexShrink: 0,
                                                    color: '#dc2626',
                                                }}
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Bell
                                                size={18}
                                                style={{
                                                    marginTop: '2px',
                                                    flexShrink: 0,
                                                    color: '#586b47',
                                                }}
                                                aria-hidden="true"
                                            />
                                        )}
                                        <div>
                                            <div
                                                style={{
                                                    fontWeight: 700,
                                                    color: isOverdue
                                                        ? '#b91c1c'
                                                        : '#202a27',
                                                }}
                                            >
                                                {isOverdue
                                                    ? `Waktu Terlewat (${formatClock(overdueTask.scheduled)})`
                                                    : `${activeTasks.length} Tugas Menunggu`}
                                            </div>
                                            <div
                                                style={{
                                                    marginTop: '3px',
                                                    color: isOverdue
                                                        ? '#991b1b'
                                                        : '#3b4640',
                                                }}
                                            >
                                                {primaryTask.title}
                                            </div>
                                            {isOverdue && (
                                                <div
                                                    style={{
                                                        marginTop: '4px',
                                                        color: '#dc2626',
                                                        fontWeight: 600,
                                                        fontSize: '11px',
                                                    }}
                                                >
                                                    Jam yang ditentukan sudah
                                                    terlewat. Perpanjang atau
                                                    atur ulang waktunya.
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        aria-label="Tutup pengingat"
                                        onClick={() => setDismissedNotice(true)}
                                        style={{
                                            background: 'transparent',
                                            border: 0,
                                            color: isOverdue
                                                ? '#991b1b'
                                                : '#5c6660',
                                            cursor: 'pointer',
                                            padding: '2px',
                                        }}
                                    >
                                        <X size={15} aria-hidden="true" />
                                    </button>
                                </div>

                                <div
                                    style={{
                                        marginTop: '10px',
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        alignItems: 'center',
                                        gap: '6px',
                                    }}
                                >
                                    <button
                                        type="button"
                                        disabled={
                                            reschedulingId === primaryTask.id
                                        }
                                        onClick={() =>
                                            extendMinutes(primaryTask, 15)
                                        }
                                        style={{
                                            padding: '5px 10px',
                                            borderRadius: '999px',
                                            border: isOverdue
                                                ? '1px solid #f87171'
                                                : '1px solid #c8d9b2',
                                            background: '#ffffff',
                                            color: isOverdue
                                                ? '#b91c1c'
                                                : '#202a27',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        +15 Menit
                                    </button>
                                    <button
                                        type="button"
                                        disabled={
                                            reschedulingId === primaryTask.id
                                        }
                                        onClick={() =>
                                            extendMinutes(primaryTask, 30)
                                        }
                                        style={{
                                            padding: '5px 10px',
                                            borderRadius: '999px',
                                            border: isOverdue
                                                ? '1px solid #f87171'
                                                : '1px solid #c8d9b2',
                                            background: '#ffffff',
                                            color: isOverdue
                                                ? '#b91c1c'
                                                : '#202a27',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        +30 Menit
                                    </button>
                                    <input
                                        type="time"
                                        aria-label="Atur jam baru"
                                        value={customTime}
                                        onChange={(e) =>
                                            setCustomTime(e.target.value)
                                        }
                                        style={{
                                            padding: '4px 8px',
                                            borderRadius: '8px',
                                            border: isOverdue
                                                ? '1px solid #f87171'
                                                : '1px solid #d5dbd2',
                                            background: '#ffffff',
                                            fontSize: '11px',
                                        }}
                                    />
                                    <button
                                        type="button"
                                        disabled={
                                            !customTime ||
                                            reschedulingId === primaryTask.id
                                        }
                                        onClick={() =>
                                            applyCustomTime(primaryTask)
                                        }
                                        style={{
                                            padding: '5px 10px',
                                            borderRadius: '999px',
                                            border: 0,
                                            background: isOverdue
                                                ? '#dc2626'
                                                : '#75865b',
                                            color: '#ffffff',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        Atur Jam
                                    </button>
                                    <Link
                                        href="/task-planner"
                                        style={{
                                            marginLeft: 'auto',
                                            fontSize: '11px',
                                            fontWeight: 700,
                                            color: isOverdue
                                                ? '#991b1b'
                                                : '#202a27',
                                            textDecoration: 'underline',
                                        }}
                                    >
                                        Buka Smart Task Planner
                                    </Link>
                                </div>
                            </div>
                        )}
                    </aside>
                )}

                {children}
            </AppContent>
        </AppShell>
    );
}
