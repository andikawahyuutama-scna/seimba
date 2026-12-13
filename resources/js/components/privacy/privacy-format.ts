import type { PrivacyConsent } from '@/types';

export function formatPrivacyTimestamp(value: string | null): string | null {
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

export function formatConsentStatus(consent: PrivacyConsent): string {
    const consentedAt = formatPrivacyTimestamp(consent.consentedAt);
    const revokedAt = formatPrivacyTimestamp(consent.revokedAt);

    const statusText = consent.allowed
        ? consentedAt
            ? `Diizinkan sejak ${consentedAt}`
            : 'Diizinkan'
        : revokedAt
          ? `Dicabut pada ${revokedAt}`
          : 'Belum diizinkan';

    return consent.version
        ? `${statusText} · Versi ${consent.version}`
        : statusText;
}
