import { AlertCircle, Plus, Save, Trash2, X } from 'lucide-react';
import type { FormEvent } from 'react';
import type {
    ScreenTimeAppRow,
    ScreenTimeCategoryOption,
} from './screen-time-types';

type Props = {
    date: string;
    today: string;
    totalHours: string;
    totalMinutes: string;
    notes: string;
    appRows: ScreenTimeAppRow[];
    categoryOptions: ScreenTimeCategoryOption[];
    editing: boolean;
    busy: boolean;
    todayEntryExists: boolean;
    successMessage: string | null;
    localError: string | null;
    errors: Record<string, string>;
    onDateChange: (value: string) => void;
    onTotalHoursChange: (value: string) => void;
    onTotalMinutesChange: (value: string) => void;
    onNotesChange: (value: string) => void;
    onAppRowChange: (
        key: string,
        field: 'appName' | 'category' | 'durationMinutes',
        value: string,
    ) => void;
    onAddAppRow: () => void;
    onRemoveAppRow: (key: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onCancelEdit: () => void;
};

export default function ScreenTimeEntryForm({
    date,
    today,
    totalHours,
    totalMinutes,
    notes,
    appRows,
    categoryOptions,
    editing,
    busy,
    todayEntryExists,
    successMessage,
    localError,
    errors,
    onDateChange,
    onTotalHoursChange,
    onTotalMinutesChange,
    onNotesChange,
    onAppRowChange,
    onAddAppRow,
    onRemoveAppRow,
    onSubmit,
    onCancelEdit,
}: Props) {
    const appError =
        errors.app_usages ??
        Object.entries(errors).find(([key]) =>
            key.startsWith('app_usages.'),
        )?.[1];

    return (
        <section
            className="screen-time__card screen-time__form-card"
            id="screen-time-form"
        >
            <header className="screen-time__card-heading">
                <div>
                    <h2>
                        {editing
                            ? 'Ubah catatan screen time'
                            : 'Catat screen time manual'}
                    </h2>
                    <p>
                        Isi total durasi dan rincian aplikasi yang kamu
                        gunakan.
                    </p>
                </div>
                {editing && <span className="screen-time__edit-badge">Edit</span>}
            </header>

            {successMessage && (
                <p className="screen-time__feedback is-success" role="status">
                    {successMessage}
                </p>
            )}

            {(localError || appError) && (
                <p className="screen-time__feedback is-error" role="alert">
                    <AlertCircle aria-hidden="true" />
                    {localError ?? appError}
                </p>
            )}

            {todayEntryExists && !editing && (
                <p className="screen-time__form-hint">
                    Data hari ini sudah tercatat. Menyimpan formulir ini akan
                    memperbarui catatan hari ini.
                </p>
            )}

            <form onSubmit={onSubmit}>
                <div className="screen-time__form-grid">
                    <label>
                        <span>Tanggal</span>
                        <input
                            type="date"
                            value={date}
                            max={today}
                            disabled={busy}
                            aria-invalid={Boolean(errors.recorded_date)}
                            onChange={(event) =>
                                onDateChange(event.target.value)
                            }
                        />
                        {errors.recorded_date && (
                            <small className="screen-time__field-error">
                                {errors.recorded_date}
                            </small>
                        )}
                    </label>

                    <div className="screen-time__duration-field">
                        <span>Total durasi</span>
                        <div>
                            <label>
                                <input
                                    type="number"
                                    min={0}
                                    max={24}
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={totalHours}
                                    disabled={busy}
                                    aria-label="Jam"
                                    onChange={(event) =>
                                        onTotalHoursChange(event.target.value)
                                    }
                                />
                                <small>jam</small>
                            </label>
                            <label>
                                <input
                                    type="number"
                                    min={0}
                                    max={59}
                                    inputMode="numeric"
                                    placeholder="0"
                                    value={totalMinutes}
                                    disabled={busy}
                                    aria-label="Menit"
                                    onChange={(event) =>
                                        onTotalMinutesChange(
                                            event.target.value,
                                        )
                                    }
                                />
                                <small>menit</small>
                            </label>
                        </div>
                        {errors.total_duration_minutes && (
                            <small className="screen-time__field-error">
                                {errors.total_duration_minutes}
                            </small>
                        )}
                    </div>
                </div>

                <label className="screen-time__notes-field">
                    <span>Catatan (opsional)</span>
                    <textarea
                        rows={2}
                        maxLength={2000}
                        placeholder="Contoh: lebih banyak fokus belajar hari ini."
                        value={notes}
                        disabled={busy}
                        onChange={(event) =>
                            onNotesChange(event.target.value)
                        }
                    />
                    {errors.notes && (
                        <small className="screen-time__field-error">
                            {errors.notes}
                        </small>
                    )}
                </label>

                <div className="screen-time__app-section">
                    <div className="screen-time__app-heading">
                        <div>
                            <strong>Penggunaan aplikasi</strong>
                            <small>
                                Opsional. Total aplikasi tidak boleh melebihi
                                total durasi.
                            </small>
                        </div>
                        <button
                            type="button"
                            className="screen-time__add-app"
                            disabled={busy || appRows.length >= 50}
                            onClick={onAddAppRow}
                        >
                            <Plus aria-hidden="true" />
                            Tambah aplikasi
                        </button>
                    </div>

                    {appRows.length > 0 ? (
                        <div className="screen-time__app-list">
                            {appRows.map((row, index) => (
                                <div
                                    className="screen-time__app-row"
                                    key={row.key}
                                >
                                    <label>
                                        <span>Aplikasi {index + 1}</span>
                                        <input
                                            type="text"
                                            maxLength={80}
                                            placeholder="Nama aplikasi"
                                            value={row.appName}
                                            disabled={busy}
                                            aria-label={`Nama aplikasi ${index + 1}`}
                                            onChange={(event) =>
                                                onAppRowChange(
                                                    row.key,
                                                    'appName',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </label>
                                    <label>
                                        <span>Kategori</span>
                                        <select
                                            value={row.category}
                                            disabled={busy}
                                            aria-label={`Kategori aplikasi ${index + 1}`}
                                            onChange={(event) =>
                                                onAppRowChange(
                                                    row.key,
                                                    'category',
                                                    event.target.value,
                                                )
                                            }
                                        >
                                            {categoryOptions.map((option) => (
                                                <option
                                                    value={option.value}
                                                    key={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label>
                                        <span>Durasi (menit)</span>
                                        <input
                                            type="number"
                                            min={0}
                                            max={1440}
                                            inputMode="numeric"
                                            placeholder="0"
                                            value={row.durationMinutes}
                                            disabled={busy}
                                            aria-label={`Durasi aplikasi ${index + 1}`}
                                            onChange={(event) =>
                                                onAppRowChange(
                                                    row.key,
                                                    'durationMinutes',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        className="screen-time__remove-app"
                                        aria-label={`Hapus aplikasi ${index + 1}`}
                                        disabled={busy}
                                        onClick={() =>
                                            onRemoveAppRow(row.key)
                                        }
                                    >
                                        <Trash2 aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="screen-time__app-empty">
                            Belum ada rincian aplikasi. Kamu tetap bisa
                            menyimpan total durasi saja.
                        </p>
                    )}
                </div>

                <div className="screen-time__form-actions">
                    <button
                        type="submit"
                        className="screen-time__submit"
                        disabled={busy}
                    >
                        <Save aria-hidden="true" />
                        {busy
                            ? 'Menyimpan...'
                            : editing
                              ? 'Perbarui catatan'
                              : 'Simpan catatan'}
                    </button>
                    {editing && (
                        <button
                            type="button"
                            className="screen-time__cancel"
                            disabled={busy}
                            onClick={onCancelEdit}
                        >
                            <X aria-hidden="true" />
                            Batal edit
                        </button>
                    )}
                </div>
            </form>
        </section>
    );
}
