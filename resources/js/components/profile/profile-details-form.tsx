import { Save } from 'lucide-react';
import type { FormEvent } from 'react';
import type { ProfileFormValues } from './profile-constants';

type Props = {
    profile: ProfileFormValues;
    onChangeField: (field: keyof ProfileFormValues, value: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    error?: string | null;
};

export default function ProfileDetailsForm({
    profile,
    onChangeField,
    onSubmit,
    error = null,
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
                        placeholder="Masukkan nama lengkap"
                        value={profile.name}
                        onChange={(event) =>
                            onChangeField('name', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Fokus keseimbangan saat ini</span>
                    <input
                        placeholder="Contoh: Menjaga energi kerja tetap stabil"
                        value={profile.focus}
                        onChange={(event) =>
                            onChangeField('focus', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Target</span>
                    <input
                        placeholder="Contoh: Meningkatkan produktivitas harian"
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
                        placeholder="Contoh: 21.00"
                        value={profile.reminderTime}
                        onChange={(event) =>
                            onChangeField('reminderTime', event.target.value)
                        }
                    />
                </label>
                <label className="profile-field">
                    <span>Hobi</span>
                    <input
                        placeholder="Contoh: Explore"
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
                        placeholder="Contoh: 18"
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
                        placeholder="Contoh: 155"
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
                        placeholder="Contoh: 50"
                        min="1"
                        max="500"
                        value={profile.weight}
                        onChange={(event) =>
                            onChangeField('weight', event.target.value)
                        }
                    />
                </label>
                {error && (
                    <p className="text-sm text-red-600" role="alert">
                        {error}
                    </p>
                )}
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
