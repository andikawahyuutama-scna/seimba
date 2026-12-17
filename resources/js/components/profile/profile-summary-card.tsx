
import { UserRound } from 'lucide-react';

type Props = {
    name: string;
    email: string;
    initials: string;
    photoUrl: string;
    joinedLabel: string | null;
    stats: {
        streakDays: number;
        consistency: number;
        challenges: number;
    };
    onOpenEdit: () => void;
};

function formatJoinedText(joinedLabel: string | null): string {
    if (joinedLabel) {
        return `Bergabung sejak ${joinedLabel}`;
    }

    return 'Anggota SEIMBA';
}

export default function ProfileSummaryCard({
    name,
    email,
    initials,
    photoUrl,
    joinedLabel,
    stats,
    onOpenEdit,
}: Props) {
    return (
        <section className="profile-summary" aria-label="Ringkasan profil">
            <div className="profile-summary__identity">
                <span className="profile-summary__avatar">
                    {photoUrl ? <img src={photoUrl} alt="" /> : initials}
                </span>

                <div className="profile-summary__details">
                    <div className="profile-summary__name">
                        <h2>{name}</h2>
                        <span>Anggota Aktif</span>
                    </div>

                    <p>{email}</p>
                    <small>{formatJoinedText(joinedLabel)}</small>
                </div>
            </div>

            <div className="profile-summary__stats">
                <button
                    className="profile-button profile-button--primary profile-summary__edit"
                    type="button"
                    onClick={onOpenEdit}
                >
                    <UserRound aria-hidden="true" />
                    Edit Profil
                </button>

                <div className="profile-summary__stat-list">
                    <div>
                        <strong>{stats.streakDays}</strong>
                        <span>Hari streak</span>
                    </div>

                    <div>
                        <strong>{stats.consistency}%</strong>
                        <span>Konsistensi</span>
                    </div>

                    <div>
                        <strong>{stats.challenges}</strong>
                        <span>Tantangan</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
