import {
    reminderItems,
    type ReminderKey,
    type ReminderPreferences,
} from './profile-constants';

type Props = {
    reminders: ReminderPreferences;
    onToggleReminder: (key: ReminderKey, checked: boolean) => void;
    onApply: () => void;
    disabled?: boolean;
    error?: string | null;
};

export default function ProfileRemindersCard({
    reminders,
    onToggleReminder,
    onApply,
    disabled = false,
    error = null,
}: Props) {
    return (
        <section className="profile-card profile-card--reminders">
            <h2>Preferensi pengingat</h2>
            <div className="profile-reminder-list">
                {reminderItems.map((item) => (
                    <label className="profile-reminder" key={item.key}>
                        <span>
                            <strong>{item.title}</strong>
                            <small>{item.description}</small>
                        </span>
                        <input
                            aria-label={item.title}
                            type="checkbox"
                            checked={reminders[item.key]}
                            onChange={(event) =>
                                onToggleReminder(item.key, event.target.checked)
                            }
                        />
                    </label>
                ))}
            </div>
            {error && (
                <small className="profile-field__error" role="alert">
                    {error}
                </small>
            )}
            <div className="profile-reminder__actions">
                <button
                    className="profile-button profile-button--primary"
                    type="button"
                    onClick={onApply}
                    disabled={disabled}
                >
                    {disabled ? 'Menyimpan…' : 'Terapkan'}
                </button>
            </div>
        </section>
    );
}
