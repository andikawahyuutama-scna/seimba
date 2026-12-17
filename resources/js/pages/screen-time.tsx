import { Head, router, usePage } from '@inertiajs/react';
import { Clock3, ShieldCheck, Smartphone } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import '../../css/dashboard.css';
import '../../css/screen-time.css';
import ScreenTimeCategoryCard from '@/components/screen-time/screen-time-category-card';
import ScreenTimeDeleteDialog from '@/components/screen-time/screen-time-delete-dialog';
import ScreenTimeEntryForm from '@/components/screen-time/screen-time-entry-form';
import ScreenTimeHistoryCard from '@/components/screen-time/screen-time-history-card';
import ScreenTimeSummaryGrid from '@/components/screen-time/screen-time-summary-grid';
import ScreenTimeTrendCard from '@/components/screen-time/screen-time-trend-card';
import {
    splitMinutes,
    type ScreenTimeAppRow,
    type ScreenTimeEntry,
    type ScreenTimePageProps,
} from '@/components/screen-time/screen-time-types';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';

let rowSequence = 0;

function nextRowKey(): string {
    rowSequence += 1;

    return `screen-time-row-${rowSequence}`;
}

function emptyRow(): ScreenTimeAppRow {
    return {
        key: nextRowKey(),
        appName: '',
        category: 'other',
        durationMinutes: '',
    };
}

function rowsFromEntry(entry: ScreenTimeEntry | null): ScreenTimeAppRow[] {
    if (!entry || entry.appUsages.length === 0) {
        return [emptyRow()];
    }

    return entry.appUsages.map((usage) => ({
        key: nextRowKey(),
        appName: usage.appName,
        category: usage.category ?? 'other',
        durationMinutes: String(usage.durationMinutes),
    }));
}

const SCREEN_TIME_SYNC_INTERVAL_MS = 15000;

export default function ScreenTime() {
    const page = usePage<ScreenTimePageProps>();
    const {
        todayEntry,
        history,
        summary,
        chart,
        categories,
        categoryOptions,
        today,
        timezone,
    } = page.props;
    const errors = (page.props.errors ?? {}) as Record<string, string>;

    const initialTotals = splitMinutes(todayEntry?.totalDurationMinutes ?? 0);

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [date, setDate] = useState(todayEntry?.recordedDate ?? today);
    const [totalHours, setTotalHours] = useState(initialTotals.hours);
    const [totalMinutes, setTotalMinutes] = useState(initialTotals.minutes);
    const [notes, setNotes] = useState(todayEntry?.notes ?? '');
    const [appRows, setAppRows] = useState<ScreenTimeAppRow[]>(() =>
        rowsFromEntry(todayEntry),
    );
    const [editingId, setEditingId] = useState<number | null>(null);
    const [processing, setProcessing] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [localError, setLocalError] = useState<string | null>(null);
    const [deletingEntry, setDeletingEntry] = useState<ScreenTimeEntry | null>(
        null,
    );
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    useEffect(() => {
        const syncScreenTime = () => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['summary', 'chart', 'categories', 'history'],
                });
            }
        };

        const interval = window.setInterval(
            syncScreenTime,
            SCREEN_TIME_SYNC_INTERVAL_MS,
        );
        document.addEventListener('visibilitychange', syncScreenTime);

        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', syncScreenTime);
        };
    }, []);

    const setFormFromEntry = (entry: ScreenTimeEntry | null) => {
        const totals = splitMinutes(entry?.totalDurationMinutes ?? 0);

        setDate(entry?.recordedDate ?? today);
        setTotalHours(totals.hours);
        setTotalMinutes(totals.minutes);
        setNotes(entry?.notes ?? '');
        setAppRows(rowsFromEntry(entry));
        setEditingId(null);
        setLocalError(null);
    };

    const startEdit = (entry: ScreenTimeEntry) => {
        const totals = splitMinutes(entry.totalDurationMinutes);

        setDate(entry.recordedDate);
        setTotalHours(totals.hours);
        setTotalMinutes(totals.minutes);
        setNotes(entry.notes);
        setAppRows(rowsFromEntry(entry));
        setEditingId(entry.id);
        setSuccessMessage(null);
        setLocalError(null);

        window.setTimeout(() => {
            document
                .getElementById('screen-time-form')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 0);
    };

    const updateAppRow = (
        key: string,
        field: 'appName' | 'category' | 'durationMinutes',
        value: string,
    ) => {
        setAppRows((rows) =>
            rows.map((row) =>
                row.key === key ? { ...row, [field]: value } : row,
            ),
        );
    };

    const removeAppRow = (key: string) => {
        setAppRows((rows) => rows.filter((row) => row.key !== key));
    };

    const totalDuration =
        (Number(totalHours) || 0) * 60 + (Number(totalMinutes) || 0);
    const appDuration = appRows.reduce(
        (sum, row) => sum + (Number(row.durationMinutes) || 0),
        0,
    );

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSuccessMessage(null);
        setLocalError(null);

        if (!date) {
            setLocalError('Tanggal wajib diisi.');
            return;
        }

        if (totalDuration < 0) {
            setLocalError('Total durasi tidak boleh negatif.');
            return;
        }

        if (totalDuration > 1440) {
            setLocalError('Total durasi maksimal 1440 menit (24 jam).');
            return;
        }

        if (appDuration > totalDuration) {
            setLocalError(
                'Total durasi aplikasi tidak boleh melebihi total durasi screen time.',
            );
            return;
        }

        const payload = {
            recorded_date: date,
            total_duration_minutes: totalDuration,
            notes: notes.trim() || null,
            app_usages: appRows
                .filter((row) => row.appName.trim() !== '')
                .map((row) => ({
                    app_name: row.appName.trim(),
                    category: row.category,
                    duration_minutes: Number(row.durationMinutes) || 0,
                })),
        };

        const wasEditing = editingId !== null;

        setProcessing(true);
        const options = {
            preserveScroll: true,
            onSuccess: (response: { props: Record<string, unknown> }) => {
                const nextProps =
                    response.props as unknown as ScreenTimePageProps;
                const savedEntry =
                    nextProps.history.find(
                        (entry) => entry.recordedDate === payload.recorded_date,
                    ) ?? nextProps.todayEntry;

                setFormFromEntry(savedEntry);
                setSuccessMessage(
                    wasEditing
                        ? 'Catatan screen time berhasil diperbarui.'
                        : 'Catatan screen time berhasil disimpan.',
                );
            },
            onFinish: () => setProcessing(false),
        };

        if (editingId !== null) {
            router.patch(`/screen-time/${editingId}`, payload, options);
        } else {
            router.post('/screen-time', payload, options);
        }
    };

    const confirmDelete = () => {
        if (!deletingEntry) {
            return;
        }

        const deletedEntry = deletingEntry;
        const deletedId = deletedEntry.id;

        setDeleteProcessing(true);
        router.delete(`/screen-time/${deletedId}`, {
            preserveScroll: true,
            onSuccess: (response: { props: Record<string, unknown> }) => {
                const next = (response.props as unknown as ScreenTimePageProps)
                    .todayEntry;

                if (
                    editingId === deletedId ||
                    deletedEntry.recordedDate === today
                ) {
                    setFormFromEntry(next);
                }
                setDeletingEntry(null);
                setSuccessMessage('Catatan screen time berhasil dihapus.');
            },
            onFinish: () => setDeleteProcessing(false),
        });
    };

    return (
        <>
            <Head title="Screen Time" />
            <div className="seimba-dashboard screen-time-page">
                <SeimbaSidebar
                    activePage="screen-time"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header screen-time-page__header">
                        <div>
                            <span>SCREEN TIME</span>
                            <h1>Pantau Penggunaan Layarmu</h1>
                            <p>
                                Catat durasi layar dan rincian aplikasi secara
                                manual, lalu lihat pola harian dan mingguanmu.
                            </p>
                        </div>
                        <div className="seimba-dashboard__header-actions screen-time__header-actions">
                            <span className="screen-time__timezone">
                                <Clock3 aria-hidden="true" />
                                {timezone}
                            </span>
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="screen-time__content">
                        <ScreenTimeSummaryGrid summary={summary} />

                        <div className="screen-time__top-grid">
                            <ScreenTimeTrendCard
                                series={chart}
                                limitMinutes={summary.limitMinutes}
                            />
                            <ScreenTimeCategoryCard categories={categories} />
                        </div>

                        <div className="screen-time__columns">
                            <ScreenTimeEntryForm
                                date={date}
                                today={today}
                                totalHours={totalHours}
                                totalMinutes={totalMinutes}
                                notes={notes}
                                appRows={appRows}
                                categoryOptions={categoryOptions}
                                editing={editingId !== null}
                                busy={processing}
                                todayEntryExists={todayEntry !== null}
                                successMessage={successMessage}
                                localError={localError}
                                errors={errors}
                                onDateChange={setDate}
                                onTotalHoursChange={setTotalHours}
                                onTotalMinutesChange={setTotalMinutes}
                                onNotesChange={setNotes}
                                onAppRowChange={updateAppRow}
                                onAddAppRow={() =>
                                    setAppRows((rows) => [...rows, emptyRow()])
                                }
                                onRemoveAppRow={removeAppRow}
                                onSubmit={submit}
                                onCancelEdit={() => {
                                    setFormFromEntry(todayEntry);
                                    setSuccessMessage(null);
                                }}
                            />

                            <ScreenTimeHistoryCard
                                entries={history}
                                editingId={editingId}
                                busy={processing || deleteProcessing}
                                onEdit={startEdit}
                                onDelete={setDeletingEntry}
                            />
                        </div>

                        <footer className="screen-time__footer">
                            <span>
                                <ShieldCheck aria-hidden="true" />
                                Data screen time hanya dapat diakses oleh
                                pemilik akun.
                            </span>
                            <span>
                                <Smartphone aria-hidden="true" />
                                Input manual • Zona waktu {timezone}
                            </span>
                        </footer>
                    </div>
                </main>
            </div>

            <ScreenTimeDeleteDialog
                entry={deletingEntry}
                busy={deleteProcessing}
                onClose={() => setDeletingEntry(null)}
                onConfirm={confirmDelete}
            />

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
            />
        </>
    );
}
