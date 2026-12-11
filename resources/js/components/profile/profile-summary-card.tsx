import { UserRound } from 'lucide-react';

type Props = {
    name: string;
    email: string;
    initials: string;
    photoUrl: string;
    onOpenEdit: () => void;
};

export default function ProfileSummaryCard({
    name,
    email,
    initials,
    photoUrl,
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
                    <small>Bergabung sejak Oktober 2026</small>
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
                        <strong>14</strong>
                        <span>Hari streak</span>
                    </div>
                    <div>
                        <strong>86%</strong>
                        <span>Konsistensi</span>
                    </div>
                    <div>
                        <strong>12</strong>
                        <span>Tantangan</span>
                    </div>
                </div>
            </div>
        </section>
    );
}
