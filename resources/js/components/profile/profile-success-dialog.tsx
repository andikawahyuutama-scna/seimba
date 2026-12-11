import {
    Bell,
    Check,
    CheckCircle2,
    Clock3,
    Flame,
    ShieldCheck,
    UserRound,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    reminderItems,
    type ReminderPreferences,
} from './profile-constants';

type Props = {
    successType: 'profile' | 'reminders' | null;
    profileName: string;
    reminders: ReminderPreferences;
    onClose: () => void;
};

export default function ProfileSuccessDialog({
    successType,
    profileName,
    reminders,
    onClose,
}: Props) {
    const enabledReminderItems = reminderItems.filter(
        (item) => reminders[item.key],
    );

    return (
        <Dialog
            open={successType !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="profile-success-dialog">
                <div className="profile-success-dialog__decoration profile-success-dialog__decoration--top" />
                <div className="profile-success-dialog__decoration profile-success-dialog__decoration--bottom" />
                <span className="profile-success-dialog__icon">
                    {successType === 'reminders' ? (
                        <Bell aria-hidden="true" />
                    ) : (
                        <ShieldCheck aria-hidden="true" />
                    )}
                </span>
                <DialogTitle>
                    {successType === 'reminders'
                        ? 'Preferensi Pengingat Diterapkan!'
                        : 'Perubahan Profil Tersimpan!'}
                </DialogTitle>
                <DialogDescription>
                    {successType === 'reminders'
                        ? `Jadwal pengingat berikut berhasil diterapkan: ${enabledReminderItems.length > 0 ? enabledReminderItems.map((item) => item.title).join(' & ') : 'tidak ada pengingat aktif'}.`
                        : `Profil akun ${profileName} sudah diperbarui dan siap digunakan di seluruh layanan SEIMBA.`}
                </DialogDescription>
                <div className="profile-success-dialog__chips">
                    {successType === 'reminders' ? (
                        enabledReminderItems.length > 0 ? (
                            enabledReminderItems.map((item) => (
                                <span key={item.key}>
                                    {item.key === 'morning' ? (
                                        <Clock3 aria-hidden="true" />
                                    ) : item.key === 'screenBreak' ? (
                                        <Bell aria-hidden="true" />
                                    ) : (
                                        <Flame aria-hidden="true" />
                                    )}
                                    {item.key === 'morning'
                                        ? 'Pagi 08.00 WIB'
                                        : item.key === 'screenBreak'
                                          ? 'Jeda > 4 Jam'
                                          : 'Insight Mingguan'}
                                </span>
                            ))
                        ) : (
                            <span>
                                <Bell aria-hidden="true" />
                                Semua pengingat nonaktif
                            </span>
                        )
                    ) : (
                        <>
                            <span>
                                <UserRound aria-hidden="true" />@
                                {profileName.toLowerCase().replace(/\s+/g, '')}
                            </span>
                            <span>
                                <CheckCircle2 aria-hidden="true" />
                                Anggota Aktif
                            </span>
                        </>
                    )}
                </div>
                <button
                    className="profile-button profile-button--primary profile-success-dialog__close"
                    type="button"
                    onClick={onClose}
                >
                    <Check aria-hidden="true" />
                    Tutup
                </button>
            </DialogContent>
        </Dialog>
    );
}