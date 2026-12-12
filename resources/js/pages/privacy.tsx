import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    Download,
    Loader2,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import '../../css/dashboard.css';
import '../../css/privacy.css';
import { privacyApi, PrivacyApiError } from '@/components/privacy/privacy-api';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import type { PrivacyConsent, PrivacyPageProps } from '@/types';

function formatTimestamp(value: string | null): string | null {
    if (!value) {
        return null;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

export default function PrivacyPage() {
    const page = usePage();
    const { consents, categories, aiConversationCount } =
        page.props as unknown as PrivacyPageProps;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const [items, setItems] = useState<PrivacyConsent[]>(consents);
    const [busyCategory, setBusyCategory] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    const descriptions = new Map(
        categories.map((category) => [category.key, category.description]),
    );

    const toggleConsent = async (consent: PrivacyConsent) => {
        if (busyCategory !== null) {
            return;
        }

        setBusyCategory(consent.category);
        setError(null);
        setNotice(null);

        try {
            const response = await privacyApi.updateConsent(
                consent.category,
                !consent.allowed,
            );

            setItems(response.consents);
            setNotice(
                consent.allowed
                    ? `Izin ${consent.label} dicabut.`
                    : `Izin ${consent.label} diberikan.`,
            );
        } catch (exception) {
            setError(
                exception instanceof PrivacyApiError
                    ? exception.message
                    : 'Perubahan izin belum dapat disimpan. Coba lagi.',
            );
        } finally {
            setBusyCategory(null);
        }
    };

    const deleteConversations = () => {
        if (deleting || aiConversationCount === 0) {
            return;
        }

        setDeleting(true);
        setError(null);
        setNotice(null);

        router.delete('/privacy/ai-conversations', {
            preserveScroll: true,
            onSuccess: () => {
                setNotice('Riwayat percakapan AI berhasil dihapus.');
            },
            onError: () =>
                setError('Riwayat percakapan AI belum dapat dihapus.'),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <>
            <Head title="Privasi & Data" />
            <div className="seimba-dashboard privacy-page">
                <SeimbaSidebar
                    activePage="privacy"
                    onOpenAssistant={() => setAssistantOpen(true)}
                />

                <main className="seimba-dashboard__main">
                    <header className="seimba-dashboard__header privacy-page__header">
                        <div>
                            <span>PRIVASI & DATA</span>
                            <h1>Kendali atas datamu</h1>
                            <p>
                                Atur izin penggunaan data untuk pendamping AI,
                                unduh salinan datamu, dan kelola riwayat
                                percakapan.
                            </p>
                        </div>
                        <div className="seimba-dashboard__header-actions">
                            <SeimbaNotificationMenu />
                            <SeimbaAccountMenu />
                        </div>
                    </header>

                    <div className="privacy-page__content">
                        {error && (
                            <p className="privacy-page__error" role="alert">
                                {error}
                            </p>
                        )}
                        {notice && (
                            <p className="privacy-page__notice" role="status">
                                {notice}
                            </p>
                        )}

                        <section className="privacy-card">
                            <div className="privacy-card__heading">
                                <div>
                                    <h2>Izin penggunaan data</h2>
                                    <p>
                                        Data hanya dipakai untuk
                                        mempersonalisasi pendamping AI. Semua
                                        izin ditolak secara bawaan dan dapat
                                        dicabut kapan saja.
                                    </p>
                                </div>
                                <span>
                                    <ShieldCheck aria-hidden="true" />
                                    Default privat
                                </span>
                            </div>

                            <ul className="privacy-consents">
                                {items.map((consent) => {
                                    const consentedAt = formatTimestamp(
                                        consent.consentedAt,
                                    );
                                    const revokedAt = formatTimestamp(
                                        consent.revokedAt,
                                    );

                                    return (
                                        <li
                                            className="privacy-consent"
                                            key={consent.category}
                                        >
                                            <div className="privacy-consent__copy">
                                                <strong>{consent.label}</strong>
                                                <p>
                                                    {descriptions.get(
                                                        consent.category,
                                                    ) ?? consent.description}
                                                </p>
                                                <small>
                                                    {consent.allowed
                                                        ? consentedAt
                                                            ? `Diizinkan sejak ${consentedAt}`
                                                            : 'Diizinkan'
                                                        : revokedAt
                                                          ? `Dicabut pada ${revokedAt}`
                                                          : 'Belum diizinkan'}
                                                    {consent.version &&
                                                        ` · Versi ${consent.version}`}
                                                </small>
                                            </div>
                                            <label className="privacy-switch">
                                                <input
                                                    type="checkbox"
                                                    checked={consent.allowed}
                                                    disabled={
                                                        busyCategory !== null
                                                    }
                                                    onChange={() =>
                                                        toggleConsent(consent)
                                                    }
                                                    aria-label={`${consent.allowed ? 'Cabut' : 'Izinkan'} ${consent.label}`}
                                                />
                                                <span aria-hidden="true">
                                                    {busyCategory ===
                                                        consent.category && (
                                                        <Loader2 className="privacy-spin" />
                                                    )}
                                                </span>
                                            </label>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>

                        <section className="privacy-card">
                            <div className="privacy-card__heading">
                                <div>
                                    <h2>Kelola datamu</h2>
                                    <p>
                                        Unduh salinan data pribadimu atau hapus
                                        data yang tidak lagi ingin disimpan.
                                    </p>
                                </div>
                            </div>

                            <div className="privacy-data-grid">
                                <article className="privacy-data-item">
                                    <span>
                                        <Download aria-hidden="true" />
                                    </span>
                                    <div>
                                        <strong>Unduh data pribadi</strong>
                                        <p>
                                            Ekspor JSON berisi profil,
                                            preferensi, tugas, check-in, screen
                                            time, dan riwayat AI. Kata sandi dan
                                            token tidak disertakan.
                                        </p>
                                    </div>
                                    <a
                                        className="privacy-data-item__action"
                                        href="/privacy/export"
                                        download
                                    >
                                        Unduh
                                    </a>
                                </article>

                                <article className="privacy-data-item">
                                    <span>
                                        <Trash2 aria-hidden="true" />
                                    </span>
                                    <div>
                                        <strong>Hapus riwayat AI</strong>
                                        <p>
                                            {aiConversationCount > 0
                                                ? `${aiConversationCount} percakapan AI akan dihapus permanen.`
                                                : 'Belum ada percakapan AI yang tersimpan.'}
                                        </p>
                                    </div>
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <button
                                                className="privacy-data-item__action is-danger"
                                                type="button"
                                                disabled={
                                                    aiConversationCount === 0 ||
                                                    deleting
                                                }
                                            >
                                                {deleting ? (
                                                    <Loader2
                                                        aria-hidden="true"
                                                        className="privacy-spin"
                                                    />
                                                ) : (
                                                    'Hapus'
                                                )}
                                            </button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogTitle>
                                                Hapus semua percakapan AI?
                                            </DialogTitle>
                                            <DialogDescription>
                                                Seluruh riwayat percakapan dan
                                                pesan AI milikmu akan dihapus
                                                permanen. Tindakan ini tidak
                                                dapat dibatalkan.
                                            </DialogDescription>
                                            <DialogFooter className="gap-2">
                                                <DialogClose asChild>
                                                    <button
                                                        type="button"
                                                        className="privacy-page__cancel"
                                                    >
                                                        Batal
                                                    </button>
                                                </DialogClose>
                                                <DialogClose asChild>
                                                    <button
                                                        type="button"
                                                        className="privacy-page__confirm"
                                                        onClick={
                                                            deleteConversations
                                                        }
                                                    >
                                                        Hapus permanen
                                                    </button>
                                                </DialogClose>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </article>

                                <article className="privacy-data-item">
                                    <span>
                                        <ShieldCheck aria-hidden="true" />
                                    </span>
                                    <div>
                                        <strong>Hapus akun</strong>
                                        <p>
                                            Penghapusan akun memerlukan kata
                                            sandi dan akan menghapus seluruh
                                            data terkait secara permanen.
                                        </p>
                                    </div>
                                    <Link
                                        className="privacy-data-item__action is-danger"
                                        href="/settings/profile"
                                    >
                                        Kelola
                                        <ArrowUpRight aria-hidden="true" />
                                    </Link>
                                </article>
                            </div>
                        </section>
                    </div>
                </main>
            </div>

            <SeimbaAiAssistant
                open={assistantOpen}
                onOpenChange={setAssistantOpen}
                showLauncher={false}
            />
        </>
    );
}
