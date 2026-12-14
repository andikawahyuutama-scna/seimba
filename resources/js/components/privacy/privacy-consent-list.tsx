import { Loader2, ShieldCheck } from 'lucide-react';
import { formatConsentStatus } from './privacy-format';
import type { PrivacyConsent } from '@/types';

type PrivacyCategoryInfo = {
    key: string;
    description: string;
};

type PrivacyConsentListProps = {
    items: PrivacyConsent[];
    categories: PrivacyCategoryInfo[];
    busyCategory: string | null;
    onToggleConsent: (consent: PrivacyConsent) => void;
};

export default function PrivacyConsentList({
    items,
    categories,
    busyCategory,
    onToggleConsent,
}: PrivacyConsentListProps) {
    const descriptions = new Map(
        categories.map((category) => [category.key, category.description]),
    );

    return (
        <section className="privacy-card">
            <div className="privacy-card__heading">
                <div>
                    <h2>Izin penggunaan data</h2>
                    <p>
                        Pilih jenis data yang boleh digunakan pendamping AI
                        untuk menyesuaikan jawabannya. Data dari kategori yang
                        tidak diizinkan tidak akan digunakan. Semua izin
                        nonaktif secara bawaan dan bisa diubah kapan saja.
                    </p>
                </div>
                <span>
                    <ShieldCheck aria-hidden="true" />
                    Default privat
                </span>
            </div>

            <ul className="privacy-consents">
                {items.map((consent) => {
                    const isUpdating = busyCategory === consent.category;

                    return (
                        <li className="privacy-consent" key={consent.category}>
                            <div className="privacy-consent__copy">
                                <strong>{consent.label}</strong>
                                <p>
                                    {descriptions.get(consent.category) ??
                                        consent.description}
                                </p>
                                <small>{formatConsentStatus(consent)}</small>
                            </div>
                            <label className="privacy-switch">
                                <input
                                    type="checkbox"
                                    checked={consent.allowed}
                                    disabled={busyCategory !== null}
                                    onChange={() => onToggleConsent(consent)}
                                    aria-label={`${consent.allowed ? 'Cabut' : 'Izinkan'} ${consent.label}`}
                                />
                                <span aria-hidden="true">
                                    {isUpdating && (
                                        <Loader2 className="privacy-spin" />
                                    )}
                                </span>
                            </label>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
