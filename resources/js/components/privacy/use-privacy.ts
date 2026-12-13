import { router } from '@inertiajs/react';
import { useState } from 'react';
import { privacyApi, PrivacyApiError } from '@/components/privacy/privacy-api';
import type { PrivacyConsent } from '@/types';

export function usePrivacy(
    initialConsents: PrivacyConsent[],
    aiConversationCount: number,
) {
    const [items, setItems] = useState<PrivacyConsent[]>(initialConsents);
    const [busyCategory, setBusyCategory] = useState<string | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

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

    return {
        items,
        busyCategory,
        deleting,
        error,
        notice,
        toggleConsent,
        deleteConversations,
    };
}
