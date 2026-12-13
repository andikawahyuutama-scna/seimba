import { Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { home } from '@/routes';

type Props = PropsWithChildren<{
    title?: string;
    description?: string;
    isRegister: boolean;
    isForgotPassword?: boolean;
    isConfirmPassword?: boolean;
}>;

export default function AuthBrandedLayout({
    children,
    title,
    description,
    isRegister,
    isForgotPassword = false,
    isConfirmPassword = false,
}: Props) {
    return (
        <main className="seimba-auth">
            <div className="seimba-auth__content">
                <section
                    className="seimba-auth__story"
                    aria-label="Tentang SEIMBA"
                >
                    <div className="seimba-auth__photo">
                        <img
                            src="/images/pictures.jpg"
                            alt="Suasana tenang untuk memulai rutinitas harian"
                        />
                    </div>
                    <div className="seimba-auth__story-copy">
                        <span className="seimba-auth__eyebrow">
                            {isRegister
                                ? 'PENDAFTARAN GRATIS'
                                : 'KESEIMBANGAN HARIAN'}
                        </span>
                        <h2>
                            {isRegister
                                ? 'Bangun kebiasaan sehat yang sesuai dengan ritmemu.'
                                : 'Mulai hari dengan ritme yang lebih terjaga.'}
                        </h2>
                        <p>
                            {isRegister
                                ? 'Siapkan ruang pribadimu untuk memantau aktivitas, suasana hati, waktu layar, dan tantangan harian.'
                                : 'Catat suasana hati, pantau waktu layar, dan dapatkan rekomendasi aktivitas ringan sesuai tingkat energimu.'}
                        </p>
                        <ul>
                            <li>
                                <CheckCircle2 aria-hidden="true" />
                                <span>
                                    Check-in mood & energi hanya 30 detik
                                </span>
                            </li>
                            {!isForgotPassword && (
                                <li>
                                    <Sparkles aria-hidden="true" />
                                    <span>
                                        Rekomendasi kegiatan harian yang
                                        personal
                                    </span>
                                </li>
                            )}
                            <li>
                                <ShieldCheck aria-hidden="true" />
                                <span>
                                    {isForgotPassword
                                        ? 'Catatan kesehatan pribadi tersimpan aman'
                                        : 'Data kesehatan pribadimu tetap aman'}
                                </span>
                            </li>
                        </ul>
                    </div>
                </section>

                <section className="seimba-auth__panel">
                    {isForgotPassword ? (
                        <div className="seimba-auth__panel-top seimba-auth__panel-top--reset">
                            <Link
                                href={home()}
                                className="seimba-auth__back"
                                aria-label="Kembali ke beranda"
                            >
                                <ArrowLeft aria-hidden="true" />
                                <span>Kembali</span>
                            </Link>
                            <span className="seimba-auth__mode">
                                Reset Kata Sandi
                            </span>
                        </div>
                    ) : (
                        <div className="seimba-auth__panel-top">
                            <Link
                                href={home()}
                                className="seimba-auth__back"
                                aria-label="Kembali ke beranda"
                            >
                                <ArrowLeft aria-hidden="true" />
                                <span>Kembali</span>
                            </Link>
                            <span className="seimba-auth__mode">
                                {isRegister
                                    ? 'Daftar akun baru'
                                    : isConfirmPassword
                                      ? 'Konfirmasi akun'
                                      : 'Masuk'}
                            </span>
                        </div>
                    )}
                    <header className="seimba-auth__heading">
                        <h1>{title}</h1>
                        <p>{description}</p>
                    </header>
                    {children}
                </section>
            </div>

            <footer className="seimba-auth__footer">
                <span>© 2026 SEIMBA • Pendamping Keseimbangan Harian</span>
                <span className="seimba-auth__footer-note">
                    Kebiasaan kecil, hidup lebih seimbang
                </span>
            </footer>
        </main>
    );
}
