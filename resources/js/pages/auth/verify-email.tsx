import { Form, Head } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, MailCheck, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { home, logout } from '@/routes';
import { send } from '@/routes/verification';

function VerifyEmailLayout({ children }: { children: ReactNode }) {
    return (
        <div className="seimba-auth">
            <div className="seimba-auth__content seimba-auth__content--verify">
                <aside className="seimba-auth__story">
                    <div className="seimba-auth__photo">
                        <img src="/images/pictures.jpg" />
                    </div>
                    <div className="seimba-auth__story-copy">
                        <div className="seimba-auth__eyebrow">SEIMBA</div>
                        <h2>Satu langkah lagi sebelum mulai</h2>
                        <p>
                            Konfirmasi alamat email kamu agar akun SEIMBA aktif
                            dan rekomendasi harianmu tetap aman.
                        </p>
                        <ul>
                            <li>
                                <CheckCircle2 aria-hidden="true" />
                                <span>
                                    Melindungi akses akun dan data aktivitas
                                </span>
                            </li>
                            <li>
                                <ShieldCheck aria-hidden="true" />
                                <span>
                                    Tautan verifikasi dikirim langsung ke kotak
                                    masukmu
                                </span>
                            </li>
                        </ul>
                    </div>
                </aside>

                <section className="seimba-auth__panel seimba-auth__panel--verify">
                    <div className="seimba-auth__panel-top seimba-auth__panel-top--verify">
                        <TextLink href={home()} className="seimba-auth__back">
                            <ArrowLeft aria-hidden="true" />
                            <span>Beranda</span>
                        </TextLink>
                        <span className="seimba-auth__mode">
                            Verifikasi Email
                        </span>
                    </div>

                    <div className="seimba-auth__heading">
                        <h1>Verifikasi email kamu</h1>
                        <p>
                            Silakan verifikasi alamat email dengan mengklik
                            tautan yang baru saja kami kirimkan.
                        </p>
                    </div>

                    {children}
                </section>
            </div>

            <footer className="seimba-auth__footer">
                <span>© 2026 SEIMBA • Pendamping Keseimbangan Harian</span>
                <span className="seimba-auth__footer-note">
                    Kebiasaan kecil, hidup lebih seimbang
                </span>
            </footer>
        </div>
    );
}

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="Verifikasi Email" />

            {status === 'verification-link-sent' && (
                <p className="seimba-auth__status">
                    Tautan verifikasi baru telah dikirim ke alamat email yang
                    kamu gunakan saat pendaftaran.
                </p>
            )}

            <Form {...send.form()} className="seimba-auth__form">
                {({ processing }) => (
                    <div className="seimba-auth__fields">
                        <p className="seimba-auth__hint">
                            <MailCheck
                                aria-hidden="true"
                                className="mr-1.5 inline size-3.5 align-text-bottom"
                            />
                            Cek folder Inbox atau Spam jika email belum
                            terlihat.
                        </p>

                        <Button
                            type="submit"
                            className="seimba-auth__submit"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Kirim ulang email verifikasi
                        </Button>
                    </div>
                )}
            </Form>

            <div className="seimba-auth__switch mt-2">
                <span>Ingin ganti akun?</span>
                <Form {...logout.form()} className="seimba-auth__logout-form">
                    <Button
                        type="submit"
                        variant="outline"
                        className="seimba-auth__logout"
                    >
                        Keluar
                    </Button>
                </Form>
            </div>
        </>
    );
}

VerifyEmail.layout = (page: ReactNode) => (
    <VerifyEmailLayout>{page}</VerifyEmailLayout>
);
