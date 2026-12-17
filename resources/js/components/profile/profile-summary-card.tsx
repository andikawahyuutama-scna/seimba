import { UserRound } from 'lucide-react';

type Props = {
    name: string;
    email: string;
    initials: string;
    photoUrl: string;
    joinedAt?: string | null;
    joinedLabel?: string | null;
    streakDays?: number;
    consistencyPercent?: number;
    completedChallenges?: number;
    onOpenEdit: () => void;
};

function formatJoinedText(
    joinedLabel?: string | null,
    joinedAt?: string | null,
): string {
    if (joinedLabel) {
        return `Bergabung sejak ${joinedLabel}`;
    }

    if (!joinedAt) {
        return 'Baru bergabung';
    }

    const parsed = new Date(joinedAt);
    if (Number.isNaN(parsed.getTime())) {
        return `Bergabung sejak ${joinedAt}`;
    }

    const formatted = new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
    }).format(parsed);

    return `Bergabung sejak ${formatted}`;
}

export default function ProfileSummaryCard({
    name,
    email,
    initials,
    photoUrl,
    joinedAt,
    joinedLabel,
    streakDays = 0,
    consistencyPercent = 0,
    completedChallenges = 0,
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
                    <small>{formatJoinedText(joinedLabel, joinedAt)}</small>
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
                        <strong>{streakDays}</strong>
                        <span>Hari streak</span>
                    </div>
                    <div>
                        <strong>{consistencyPercent}%</strong>
                        <span>Konsistensi</span>
                    </div>
                    <div>
                        <strong>{completedChallenges}</strong>
                        <span>Tantangan</span>
                    </div>
                </div>
            </div>
        </section>
    );
}