import { CheckCircle2 } from 'lucide-react';
import type { FormEvent } from 'react';
import type { MoodName } from '@/components/seimba-demo-context';
import { moodOptions } from './mood-energy-constants';

type Props = {
    dateLabel: string;
    mood: MoodName;
    energy: number;
    focus: number;
    note: string;
    onMoodChange: (mood: MoodName) => void;
    onEnergyChange: (energy: number) => void;
    onFocusChange: (focus: number) => void;
    onNoteChange: (note: string) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    busy?: boolean;
};

export default function MoodEnergyCheckinForm({
    dateLabel,
    mood,
    energy,
    focus,
    note,
    onMoodChange,
    onEnergyChange,
    onFocusChange,
    onNoteChange,
    onSubmit,
    busy = false,
}: Props) {
    return (
        <form className="mood-energy__checkin" onSubmit={onSubmit}>
            <div className="mood-energy__section-heading">
                <h2>Kondisi hari ini</h2>
                <span>{dateLabel}</span>
            </div>

            <fieldset className="mood-energy__choice-group">
                <legend>Mood</legend>
                <div className="mood-energy__mood-options">
                    {moodOptions.map(({ name, icon: Icon }) => (
                        <button
                            type="button"
                            className={
                                mood === name ? 'is-selected' : undefined
                            }
                            aria-pressed={mood === name}
                            key={name}
                            onClick={() => onMoodChange(name)}
                        >
                            <Icon aria-hidden="true" />
                            {name}
                        </button>
                    ))}
                </div>
            </fieldset>

            <div className="mood-energy__levels">
                <fieldset className="mood-energy__choice-group">
                    <legend>
                        <span>Energi</span>
                        <small>{energy} / 5</small>
                    </legend>
                    <div
                        className="mood-energy__level-options"
                        role="group"
                        aria-label="Pilih level energi"
                    >
                        {[1, 2, 3, 4, 5].map((level) => (
                            <button
                                type="button"
                                aria-pressed={energy === level}
                                className={
                                    energy === level ? 'is-selected' : undefined
                                }
                                key={level}
                                onClick={() => onEnergyChange(level)}
                            >
                                {level}
                            </button>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="mood-energy__choice-group">
                    <legend>
                        <span>Fokus</span>
                        <small>{focus} / 5</small>
                    </legend>
                    <div
                        className="mood-energy__level-options"
                        role="group"
                        aria-label="Pilih level fokus"
                    >
                        {[1, 2, 3, 4, 5].map((level) => (
                            <button
                                type="button"
                                aria-pressed={focus === level}
                                className={
                                    focus === level ? 'is-selected' : undefined
                                }
                                key={level}
                                onClick={() => onFocusChange(level)}
                            >
                                {level}
                            </button>
                        ))}
                    </div>
                </fieldset>
            </div>

            <label className="mood-energy__note">
                <span>Catatan (opsional)</span>
                <textarea
                    placeholder="Tulis catatan singkat hari ini..."
                    rows={2}
                    value={note}
                    onChange={(event) => onNoteChange(event.target.value)}
                />
            </label>

            <div className="mood-energy__save-row">
                <button
                    className="mood-energy__save"
                    type="submit"
                    disabled={busy}
                >
                    <CheckCircle2 aria-hidden="true" />
                    {busy ? 'Menyimpan...' : 'Simpan Refleksi'}
                </button>
            </div>
        </form>
    );
}
