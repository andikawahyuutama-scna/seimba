import { BellRing, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
    disablePush,
    enablePush,
    fetchPushStatus,
    getBrowserSubscription,
    isPushSupported,
    PushApiError,
} from '@/lib/push';

type PushState =
    | 'checking'
    | 'unsupported'
    | 'disabled'
    | 'denied'
    | 'subscribed'
    | 'unsubscribed'
    | 'error';

const statusCopy: Record<PushState, string> = {
    checking: 'Memeriksa status notifikasi push…',
    unsupported: 'Browser ini belum mendukung notifikasi push.',
    disabled: 'Notifikasi push belum diaktifkan oleh administrator SEIMBA.',
    denied: 'Izin notifikasi diblokir. Aktifkan izin situs di pengaturan browser, lalu muat ulang halaman.',
    subscribed: 'Browser ini menerima pengingat SEIMBA.',
    unsubscribed:
        'Aktifkan agar pengingat penting muncul meski SEIMBA tidak sedang dibuka.',
    error: 'Status notifikasi push belum dapat dimuat.',
};

export default function ProfilePushCard() {
    const [state, setState] = useState<PushState>('checking');
    const [publicKey, setPublicKey] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        const load = async () => {
            if (!isPushSupported()) {
                if (active) {
                    setState('unsupported');
                }

                return;
            }

            try {
                const status = await fetchPushStatus();

                if (!active) {
                    return;
                }

                setPublicKey(status.vapidPublicKey);

                const browserSubscription = await getBrowserSubscription();

                if (!active) {
                    return;
                }

                const isSubscribed =
                    browserSubscription !== null &&
                    status.subscriptions.some(
                        (subscription) =>
                            subscription.endpoint ===
                            browserSubscription.endpoint,
                    );

                if (!status.enabled && !isSubscribed) {
                    setState('disabled');
                } else if (
                    Notification.permission === 'denied' &&
                    !isSubscribed
                ) {
                    setState('denied');
                } else {
                    setState(isSubscribed ? 'subscribed' : 'unsubscribed');
                }
            } catch {
                if (active) {
                    setState('error');
                }
            }
        };

        void load();

        return () => {
            active = false;
        };
    }, []);

    const handleEnable = async () => {
        if (busy) {
            return;
        }

        setBusy(true);
        setError(null);

        try {
            const status = await fetchPushStatus();

            if (!status.enabled || !status.vapidPublicKey) {
                setState('disabled');
                setError(
                    'Notifikasi push belum dikonfigurasi di server SEIMBA.',
                );

                return;
            }

            await enablePush(status.vapidPublicKey);
            setPublicKey(status.vapidPublicKey);
            setState('subscribed');
        } catch (caught) {
            if (caught instanceof PushApiError) {
                setError(caught.message);

                if (Notification.permission === 'denied') {
                    setState('denied');
                }
            } else {
                setError('Notifikasi push belum dapat diaktifkan. Coba lagi.');
            }
        } finally {
            setBusy(false);
        }
    };

    const handleDisable = async () => {
        if (busy) {
            return;
        }

        setBusy(true);
        setError(null);

        try {
            await disablePush();
            setState('unsubscribed');
        } catch {
            setError('Browser ini belum dapat diputuskan. Coba lagi.');
        } finally {
            setBusy(false);
        }
    };

    const showStatus = state !== 'checking';

    const renderAction = () => {
        if (state === 'subscribed') {
            return (
                <button
                    className="profile-button profile-button--outline"
                    type="button"
                    onClick={handleDisable}
                    disabled={busy}
                >
                    {busy ? (
                        <Loader2
                            aria-hidden="true"
                            className="profile-push__spin"
                        />
                    ) : null}
                    Putuskan browser ini
                </button>
            );
        }

        if (state === 'checking') {
            return (
                <span className="profile-push__checking">
                    <Loader2
                        aria-hidden="true"
                        className="profile-push__spin"
                    />
                    Memeriksa…
                </span>
            );
        }

        if (state === 'unsubscribed') {
            return (
                <button
                    className="profile-button profile-button--primary"
                    type="button"
                    onClick={handleEnable}
                    disabled={busy || publicKey === null}
                >
                    {busy ? (
                        <Loader2
                            aria-hidden="true"
                            className="profile-push__spin"
                        />
                    ) : null}
                    Aktifkan notifikasi
                </button>
            );
        }

        return null;
    };

    return (
        <section className="profile-card profile-card--push">
            <div className="profile-push__heading">
                <span className="profile-push__icon" aria-hidden="true">
                    <BellRing />
                </span>
                <div>
                    <h2>Notifikasi push</h2>
                    <p>
                        Pengingat penting bisa muncul di perangkat ini meski
                        SEIMBA sedang tertutup.
                    </p>
                </div>
            </div>

            {showStatus && (
                <p
                    className={`profile-push__status profile-push__status--${state}`}
                    role="status"
                    aria-live="polite"
                >
                    {statusCopy[state]}
                </p>
            )}

            <p className="profile-push__privacy">
                Isi pengingat di layar kunci dibuat umum. Detail tugas, mood,
                dan screen time hanya terlihat setelah membuka SEIMBA.
            </p>

            {error && (
                <small className="profile-field__error" role="alert">
                    {error}
                </small>
            )}

            <div className="profile-push__actions">{renderAction()}</div>
        </section>
    );
}
