import { Camera, Mail, Phone, Save, UserRound } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

const COUNTRY_DIAL_CODES = [
    { code: '+62', label: 'Indonesia (+62)' },
    { code: '+60', label: 'Malaysia (+60)' },
    { code: '+65', label: 'Singapura (+65)' },
    { code: '+1', label: 'Amerika Serikat / Kanada (+1)' },
    { code: '+44', label: 'Inggris (+44)' },
    { code: '+61', label: 'Australia (+61)' },
    { code: '+81', label: 'Jepang (+81)' },
    { code: '+82', label: 'Korea Selatan (+82)' },
] as const;

type Props = {
    open: boolean;
    currentEmail: string;
    currentPhone?: string;
    initials: string;
    photoUrl: string;
    onOpenChange: (open: boolean) => void;
    onPhotoChange: (file: File | null, url: string, remove?: boolean) => void;
    onSaveAccount: (newEmail?: string, newPhone?: string) => void;
    serverError?: string | null;
};

function normalizePhoneWithCountry(
    countryCode: string,
    rawPhone: string,
): string {
    const trimmed = rawPhone.trim();
    if (!trimmed) {
        return '';
    }

    if (trimmed.startsWith('+')) {
        return trimmed.replace(/\s+/g, '');
    }

    const digitsOnly = trimmed.replace(/\D/g, '');
    if (!digitsOnly) {
        return '';
    }

    const withoutLeadingZero =
        countryCode === '+62' && digitsOnly.startsWith('0')
            ? digitsOnly.slice(1)
            : digitsOnly;

    return `${countryCode}${withoutLeadingZero}`;
}

export default function ProfileEditDialog({
    open,
    currentEmail,
    currentPhone = '',
    initials,
    photoUrl,
    onOpenChange,
    onPhotoChange,
    onSaveAccount,
    serverError = null,
}: Props) {
    const photoInput = useRef<HTMLInputElement>(null);
    const photoUrlRef = useRef<string | null>(null);

    const [editError, setEditError] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [countryCode, setCountryCode] = useState<string>('+62');
    const [newPhone, setNewPhone] = useState('');
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);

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
        setCountryCode('+62');
        setNewPhone('');
        setPhotoFile(null);
        setRemovePhoto(false);
    };

    useEffect(() => {
        if (!open) {
            resetFields();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const handleDialogChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            resetFields();
            onPhotoChange(null, '');
        }
        onOpenChange(nextOpen);
    };

    const selectPhoto = (file?: File) => {
        setEditError('');

        if (!file) {
            return;
        }

        if (
            file.type !== 'image/jpeg' &&
            file.type !== 'image/png' &&
            file.type !== 'image/webp'
        ) {
            setEditError('Pilih file gambar dengan format JPG, PNG, atau WebP.');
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
        setRemovePhoto(false);
        onPhotoChange(file, url);
    };

    const clearPhoto = () => {
        if (photoUrlRef.current) {
            URL.revokeObjectURL(photoUrlRef.current);
            photoUrlRef.current = null;
        }

        const shouldRemove = photoFile === null;
        setPhotoFile(null);
        setRemovePhoto(shouldRemove);
        onPhotoChange(null, '', shouldRemove);
        if (photoInput.current) {
            photoInput.current.value = '';
        }
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setEditError('');

        const email = newEmail.trim();
        const formattedPhone = normalizePhoneWithCountry(countryCode, newPhone);

        if (!email && !formattedPhone && !photoFile && !removePhoto) {
            setEditError(
                'Pilih foto baru, hapus foto, atau isi email/nomor telepon baru terlebih dahulu.',
            );

            return;
        }

        onSaveAccount(email || undefined, formattedPhone || undefined);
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
                            Perbarui foto profil, email, dan nomor telepon Anda
                            di satu tempat.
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
                            <small>Format JPG, PNG, atau WebP. Maks. 2MB.</small>
                        </div>
                        <div className="profile-photo-row__actions">
                            <input
                                ref={photoInput}
                                accept="image/jpeg,image/png,image/webp"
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
                                    onClick={clearPhoto}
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
                        <h3>
                            <Phone aria-hidden="true" />
                            Nomor Telepon
                        </h3>
                        <div className="profile-edit-grid">
                            <label className="profile-field">
                                <span>Nomor Telepon Saat Ini</span>
                                <input
                                    type="tel"
                                    value={currentPhone || 'Belum diatur'}
                                    readOnly
                                />
                            </label>
                            <label className="profile-field">
                                <span>Kode Negara</span>
                                <select
                                    aria-label="Kode negara"
                                    value={countryCode}
                                    onChange={(event) =>
                                        setCountryCode(event.target.value)
                                    }
                                    style={{ width: '100%' }}
                                >
                                    {COUNTRY_DIAL_CODES.map((item) => (
                                        <option
                                            key={item.code}
                                            value={item.code}
                                        >
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="profile-field">
                                <span>Nomor Telepon Baru</span>
                                <input
                                    type="tel"
                                    placeholder="Contoh: 81234567890"
                                    value={newPhone}
                                    onChange={(event) =>
                                        setNewPhone(event.target.value)
                                    }
                                    style={{ width: '100%' }}
                                />
                            </label>
                        </div>
                    </div>

                    {(editError || serverError) && (
                        <p className="profile-edit-error" role="alert">
                            {editError || serverError}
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
