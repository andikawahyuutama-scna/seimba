import { Save } from 'lucide-react';
import type { FormEvent } from 'react';
import type { ProfileFormValues } from './profile-constants';

type Props = {
    profile: ProfileFormValues;
    onChangeField: (field: keyof ProfileFormValues, value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function ProfileDetailsForm({
    profile,
    onChangeField,
    onSubmit,
}: Props) {
    return (
        <section className="profile-card profile-card--details">
            <h2>Informasi pribadi & target</h2>
            <form className="profile-form" onSubmit={onSubmit}>
                <label className="profile-field">
                    <span>Nama lengkap</span>
                    <input
                        autoComplete="name"
                        required
                        value={profile.name}
                        onChange={(event) =>
                            onChangeField('name', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Fokus keseimbangan saat ini</span>
                    <input
                        value={profile.focus}
                        onChange={(event) =>
                            onChangeField('focus', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Target</span>
                    <input
                        value={profile.goal}
                        onChange={(event) =>
                            onChangeField('goal', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Jam tidur</span>
                    <input
                        type="text"
                        value={profile.reminderTime}
                        onChange={(event) =>
                            onChangeField('reminderTime', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Hobi</span>
                    <input
                        value={profile.hobby}
                        onChange={(event) =>
                            onChangeField('hobby', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Usia</span>
                    <input
                        type="number"
                        min="1"
                        max="120"
                        value={profile.age}
                        onChange={(event) =>
                            onChangeField('age', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Tinggi badan (cm)</span>
                    <input
                        type="number"
                        min="1"
                        max="300"
                        value={profile.height}
                        onChange={(event) =>
                            onChangeField('height', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Berat badan (kg)</span>
                    <input
                        type="number"
                        min="1"
                        max="500"
                        value={profile.weight}
                        onChange={(event) =>
                            onChangeField('weight', event.target.value)
                        }
                    />
                </label>
                <div className="profile-form__actions">
                    <button
                        className="profile-button profile-button--primary"
                        type="submit"
                    >
                        <Save aria-hidden="true" />
                        Simpan Perubahan
                    </button>
                </div>
            </form>
        </section>
    );
}
