import { Pencil, Smartphone, Trash2 } from 'lucide-react';
import {
    categoryColor,
    formatMinutes,
    type ScreenTimeEntry,
} from './screen-time-types';

type Props = {
    entries: ScreenTimeEntry[];
    editingId: number | null;
    busy: boolean;
    onEdit: (entry: ScreenTimeEntry) => void;
    onDelete: (entry: ScreenTimeEntry) => void;
};

export default function ScreenTimeHistoryCard({
    entries,
    editingId,
    busy,
    onEdit,
    onDelete,
}: Props) {
    return (
        <section className="screen-time__card screen-time__history-card">
            <header className="screen-time__card-heading">
                <div>
                    <h2>Riwayat pencatatan</h2>
                    <p>
                        {entries.length > 0
                            ? `${entries.length} catatan terakhir`
                            : 'Belum ada catatan'}
                    </p>
                </div>
                <span className="screen-time__history-count">
                    {entries.length}
                </span>
            </header>

            {busy && (
                <p className="screen-time__loading" role="status">
                    Memuat perubahan...
                </p>
            )}

            {entries.length > 0 ? (
                <ul className="screen-time__history-list">
                    {entries.map((entry) => (
                        <li
                            key={entry.id}
                            className={
                                editingId === entry.id
                                    ? 'is-editing'
                                    : undefined
                            }
                        >
                            <div className="screen-time__history-main">
                                <div className="screen-time__history-date">
                                    <strong>{entry.dateLabel}</strong>
                                    <span>{entry.totalLabel}</span>
                                </div>

                                <div className="screen-time__history-detail">
                                    {entry.appUsages.length > 0 ? (
                                        <div className="screen-time__history-apps">
                                            {entry.appUsages
                                                .slice(0, 4)
                                                .map((usage) => (
                                                    <span key={usage.id}>
                                                        <i
                                                            style={{
                                                                background:
                                                                    categoryColor(
                                                                        usage.category ??
                                                                            'other',
                                                                    ),
                                                            }}
                                                        />
                                                        {usage.appName}{' '}
                                                        <small>
                                                            {formatMinutes(
                                                                usage.durationMinutes,
                                                            )}
                                                        </small>
                                                    </span>
                                                ))}
                                            {entry.appUsages.length > 4 && (
                                                <span className="is-more">
                                                    +
                                                    {entry.appUsages.length - 4}{' '}
                                                    aplikasi
                                                </span>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="screen-time__history-no-apps">
                                            Tanpa rincian aplikasi
                                        </span>
                                    )}
                                    {entry.notes && <p>{entry.notes}</p>}
                                </div>
                            </div>

                            <div className="screen-time__history-actions">
                                <button
                                    type="button"
                                    aria-label={`Ubah catatan ${entry.dateLabel}`}
                                    title="Ubah catatan"
                                    disabled={busy}
                                    onClick={() => onEdit(entry)}
                                >
                                    <Pencil aria-hidden="true" />
                                </button>
                                <button
                                    type="button"
                                    className="is-danger"
                                    aria-label={`Hapus catatan ${entry.dateLabel}`}
                                    title="Hapus catatan"
                                    disabled={busy}
                                    onClick={() => onDelete(entry)}
                                >
                                    <Trash2 aria-hidden="true" />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="screen-time__empty-state">
                    <Smartphone aria-hidden="true" />
                    <strong>Belum ada catatan screen time</strong>
                    <p>
                        Gunakan formulir di samping untuk menambahkan durasi
                        layar pertamamu. Kamu bisa mulai dari total durasi saja.
                    </p>
                </div>
            )}
        </section>
    );
}
