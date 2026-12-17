import type {
    PreferenceFormValues,
    PreferenceOption,
} from './profile-constants';

type Props = {
    values: PreferenceFormValues;
    timezoneOptions: PreferenceOption[];
    errors: Record<string, string>;
    processing: boolean;
    onChange: (
        field: keyof PreferenceFormValues,
        value: string | number | boolean,
    ) => void;
    onSubmit: () => void;
};

export default function ProfilePreferencesCard({
    values,
    timezoneOptions,
    errors,
    processing,
    onChange,
    onSubmit,
}: Props) {
    return (
        <section className="profile-card profile-card--preferences">
            <h2>Preferensi aplikasi</h2>
            <form
                className="profile-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    onSubmit();
                }}
            >
                <div className="profile-form__split profile-form__split--single">
                    <label className="profile-field">
                        <span>Zona waktu</span>
                        <select
                            value={values.timezone}
                            onChange={(event) =>
                                onChange('timezone', event.target.value)
                            }
                        >
                            {timezoneOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {errors.timezone && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.timezone}
                            </small>
                        )}
                    </label>
                </div>

                <div className="profile-form__split">
                    <label className="profile-field">
                        <span>Target produktif harian (menit)</span>
                        <input
                            type="number"
                            min={5}
                            max={1440}
                            value={values.daily_goal_minutes}
                            onChange={(event) =>
                                onChange(
                                    'daily_goal_minutes',
                                    Number(event.target.value),
                                )
                            }
                        />
                        {errors.daily_goal_minutes && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.daily_goal_minutes}
                            </small>
                        )}
                    </label>
                    <label className="profile-field">
                        <span>Batas screen time harian (menit)</span>
                        <input
                            type="number"
                            min={30}
                            max={1440}
                            value={values.daily_screen_time_limit_minutes}
                            onChange={(event) =>
                                onChange(
                                    'daily_screen_time_limit_minutes',
                                    Number(event.target.value),
                                )
                            }
                        />
                        {errors.daily_screen_time_limit_minutes && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.daily_screen_time_limit_minutes}
                            </small>
                        )}
                    </label>
                </div>

                <div className="profile-form__split profile-form__split--three">
                    <label className="profile-field">
                        <span>Durasi fokus (menit)</span>
                        <input
                            type="number"
                            min={5}
                            max={180}
                            value={values.preferred_work_duration}
                            onChange={(event) =>
                                onChange(
                                    'preferred_work_duration',
                                    Number(event.target.value),
                                )
                            }
                        />
                        {errors.preferred_work_duration && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.preferred_work_duration}
                            </small>
                        )}
                    </label>
                    <label className="profile-field">
                        <span>Durasi jeda (menit)</span>
                        <input
                            type="number"
                            min={1}
                            max={60}
                            value={values.preferred_break_duration}
                            onChange={(event) =>
                                onChange(
                                    'preferred_break_duration',
                                    Number(event.target.value),
                                )
                            }
                        />
                        {errors.preferred_break_duration && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.preferred_break_duration}
                            </small>
                        )}
                    </label>
                    <label className="profile-field">
                        <span>Jam check-in</span>
                        <input
                            type="time"
                            value={values.daily_check_in_time}
                            onChange={(event) =>
                                onChange(
                                    'daily_check_in_time',
                                    event.target.value,
                                )
                            }
                        />
                        {errors.daily_check_in_time && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.daily_check_in_time}
                            </small>
                        )}
                    </label>
                </div>

                <div className="profile-form__split">
                    <label className="profile-field">
                        <span>Batas pengingat harian</span>
                        <input
                            type="number"
                            min={1}
                            max={10}
                            value={values.daily_reminder_limit}
                            onChange={(event) =>
                                onChange(
                                    'daily_reminder_limit',
                                    Number(event.target.value),
                                )
                            }
                        />
                        {errors.daily_reminder_limit && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.daily_reminder_limit}
                            </small>
                        )}
                    </label>
                    <label className="profile-field">
                        <span>Awal jam tenang</span>
                        <input
                            type="time"
                            value={values.quiet_hours_start}
                            required={values.quiet_hours_enabled}
                            disabled={!values.quiet_hours_enabled}
                            onChange={(event) =>
                                onChange(
                                    'quiet_hours_start',
                                    event.target.value,
                                )
                            }
                        />
                        {errors.quiet_hours_start && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.quiet_hours_start}
                            </small>
                        )}
                    </label>
                    <label className="profile-field">
                        <span>Akhir jam tenang</span>
                        <input
                            type="time"
                            value={values.quiet_hours_end}
                            required={values.quiet_hours_enabled}
                            disabled={!values.quiet_hours_enabled}
                            onChange={(event) =>
                                onChange('quiet_hours_end', event.target.value)
                            }
                        />
                        {errors.quiet_hours_end && (
                            <small
                                className="profile-field__error"
                                role="alert"
                            >
                                {errors.quiet_hours_end}
                            </small>
                        )}
                    </label>
                </div>

                <div className="profile-preferences__toggles">
                    <label className="profile-reminder">
                        <span>
                            <strong>Jam tenang</strong>
                            <small>
                                Tunda pengingat pada rentang jam ini, termasuk
                                rentang yang melewati tengah malam.
                            </small>
                        </span>
                        <input
                            type="checkbox"
                            checked={values.quiet_hours_enabled}
                            onChange={(event) =>
                                onChange(
                                    'quiet_hours_enabled',
                                    event.target.checked,
                                )
                            }
                        />
                    </label>
                    <label className="profile-reminder">
                        <span>
                            <strong>Notifikasi</strong>
                            <small>
                                Terima kabar penting dan ringkasan akun.
                            </small>
                        </span>
                        <input
                            type="checkbox"
                            checked={values.notifications}
                            onChange={(event) =>
                                onChange('notifications', event.target.checked)
                            }
                        />
                    </label>
                    <label className="profile-reminder">
                        <span>
                            <strong>Pengingat pintar</strong>
                            <small>
                                Aktifkan pengingat otomatis sesuai preferensi di
                                samping.
                            </small>
                        </span>
                        <input
                            type="checkbox"
                            checked={values.reminder_enabled}
                            onChange={(event) =>
                                onChange(
                                    'reminder_enabled',
                                    event.target.checked,
                                )
                            }
                        />
                    </label>
                </div>

                <div className="profile-form__actions">
                    <button
                        className="profile-button profile-button--primary"
                        type="submit"
                        disabled={processing}
                    >
                        Simpan Preferensi
                    </button>
                </div>
            </form>
        </section>
    );
}
