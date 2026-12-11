import {
    Camera,
    Eye,
    EyeOff,
    KeyRound,
    Mail,
    Save,
    UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

type Props = {
    open: boolean;
    currentEmail: string;
    initials: string;
    photoUrl: string;
    onOpenChange: (open: boolean) => void;
    onPhotoChange: (file: File | null, url: string) => void;
    onSaveAccount: (newEmail: string) => void;
};

export default function ProfileEditDialog({
    open,
    currentEmail,
    initials,
    photoUrl,
    onOpenChange,
    onPhotoChange,
    onSaveAccount,
}: Props) {
    const photoInput = useRef<HTMLInputElement>(null);
    const photoUrlRef = useRef<string | null>(null);

    const [editError, setEditError] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPasswords, setShowPasswords] = useState(false);
    const [photoFile, setPhotoFile] = useState<File | null>(null);

    useEffect(() => {
        return () => {
            if (photoUrlRef.current) {
                URL.revokeObjectURL(photoUrlRef.current);
            }
        };
    }, []);

    const resetFields = () => {
        setEditError('');
        setNewEmail('');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowPasswords(false);
    };

    const handleDialogChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            resetFields();
        }
        onOpenChange(nextOpen);
    };

    const selectPhoto = (file?: File) => {
        setEditError('');

        if (!file) {
            return;
        }

        if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
            setEditError('Pilih file gambar dengan format JPG atau PNG.');
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            setEditError('Ukuran foto maksimal 2 MB.');
            return;
        }

        if (photoUrlRef.current) {
            URL.revokeObjectURL(photoUrlRef.current);
        }

        const url = URL.createObjectURL(file);
        photoUrlRef.current = url;
        setPhotoFile(file);
        onPhotoChange(file, url);
    };

    const removePhoto = () => {
        if (photoUrlRef.current) {
            URL.revokeObjectURL(photoUrlRef.current);
            photoUrlRef.current = null;
        }

        setPhotoFile(null);
        onPhotoChange(null, '');
        if (photoInput.current) {
            photoInput.current.value = '';
        }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setEditError('');

        if (currentPassword || newPassword || confirmPassword) {
            if (!currentPassword) {
                setEditError('Masukkan kata sandi lama untuk menggantinya.');
                return;
            }

            if (newPassword !== confirmPassword) {
                setEditError('Konfirmasi kata sandi baru belum cocok.');
                return;
            }

            if (newPassword.length < 8) {
                setEditError('Kata sandi baru minimal 8 karakter.');
                return;
            }
        }

        onSaveAccount(newEmail.trim());
        resetFields();
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={handleDialogChange}>
            <DialogContent className="profile-edit-dialog">
                <div className="profile-edit-dialog__heading">
                    <span className="profile-edit-dialog__heading-icon">
                        <UserRound aria-hidden="true" />
                    </span>
                    <div>
                        <DialogTitle>Edit Profil & Keamanan</DialogTitle>
                        <DialogDescription>
                            Perbarui foto profil, email, dan kata sandi Anda di
                            satu tempat.
                        </DialogDescription>
                    </div>
                </div>

                <form className="profile-edit-form" onSubmit={handleSubmit}>
                    <div className="profile-photo-row">
                        <span className="profile-photo-row__avatar">
                            {photoUrl ? (
                                <img src={photoUrl} alt="" />
                            ) : (
                                initials
                            )}
                            <Camera aria-hidden="true" />
                        </span>
                        <div className="profile-photo-row__copy">
                            <strong>Foto Profil</strong>
                            <small>Format JPG atau PNG. Maks. 2MB.</small>
                        </div>
                        <div className="profile-photo-row__actions">
                            <input
                                ref={photoInput}
                                accept="image/png,image/jpeg"
                                className="profile-photo-input"
                                type="file"
                                aria-label="Pilih foto profil"
                                onChange={(event) =>
                                    selectPhoto(event.target.files?.[0])
                                }
                            />
                            <button
                                className="profile-button profile-button--primary profile-button--compact"
                                type="button"
                                onClick={() => photoInput.current?.click()}
                            >
                                <Camera aria-hidden="true" />
                                Unggah Foto Baru
                            </button>
                            {photoFile && (
                                <button
                                    className="profile-text-button"
                                    type="button"
                                    onClick={removePhoto}
                                >
                                    Hapus
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="profile-edit-section">
                        <h3>
                            <Mail aria-hidden="true" />
                            Email
                        </h3>
                        <div className="profile-edit-grid">
                            <label className="profile-field">
                                <span>Email Saat Ini</span>
                                <input
                                    type="email"
                                    value={currentEmail}
                                    readOnly
                                />
                            </label>
                            <label className="profile-field">
                                <span>Email Baru</span>
                                <input
                                    type="email"
                                    placeholder="Masukkan email baru"
                                    value={newEmail}
                                    onChange={(event) =>
                                        setNewEmail(event.target.value)
                                    }
                                />
                            </label>
                        </div>
                    </div>

                    <div className="profile-edit-section">
                        <div className="profile-edit-section__heading">
                            <h3>
                                <KeyRound aria-hidden="true" />
                                Ubah Kata Sandi (Opsional)
                            </h3>
                            <button
                                className="profile-password-toggle"
                                type="button"
                                aria-label={
                                    showPasswords
                                        ? 'Sembunyikan kata sandi'
                                        : 'Tampilkan kata sandi'
                                }
                                onClick={() =>
                                    setShowPasswords((current) => !current)
                                }
                            >
                                {showPasswords ? (
                                    <EyeOff aria-hidden="true" />
                                ) : (
                                    <Eye aria-hidden="true" />
                                )}
                            </button>
                        </div>
                        <label className="profile-field">
                            <span>Kata Sandi Lama</span>
                            <input
                                autoComplete="current-password"
                                type={showPasswords ? 'text' : 'password'}
                                placeholder="Masukkan kata sandi lama"
                                value={currentPassword}
                                onChange={(event) =>
                                    setCurrentPassword(event.target.value)
                                }
                            />
                        </label>
                        <div className="profile-edit-grid">
                            <label className="profile-field">
                                <span>Kata Sandi Baru</span>
                                <input
                                    autoComplete="new-password"
                                    type={showPasswords ? 'text' : 'password'}
                                    placeholder="Masukkan kata sandi baru"
                                    value={newPassword}
                                    onChange={(event) =>
                                        setNewPassword(event.target.value)
                                    }
                                />
                            </label>
                            <label className="profile-field">
                                <span>Konfirmasi Kata Sandi Baru</span>
                                <input
                                    autoComplete="new-password"
                                    type={showPasswords ? 'text' : 'password'}
                                    placeholder="Ulangi kata sandi baru"
                                    value={confirmPassword}
                                    onChange={(event) =>
                                        setConfirmPassword(event.target.value)
                                    }
                                />
                            </label>
                        </div>
                    </div>

                    {editError && (
                        <p className="profile-edit-error" role="alert">
                            {editError}
                        </p>
                    )}

                    <div className="profile-edit-form__actions">
                        <button
                            className="profile-button profile-button--outline"
                            type="button"
                            onClick={() => handleDialogChange(false)}
                        >
                            Batal
                        </button>
                        <button
                            className="profile-button profile-button--primary"
                            type="submit"
                        >
                            <Save aria-hidden="true" />
                            Simpan Perubahan
                        </button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
