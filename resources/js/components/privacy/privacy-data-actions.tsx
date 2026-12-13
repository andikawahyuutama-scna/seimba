import { Link } from '@inertiajs/react';
import { ArrowUpRight, Download, ShieldCheck, Trash2 } from 'lucide-react';
import PrivacyDeleteAiDialog from './privacy-delete-ai-dialog';

type PrivacyDataActionsProps = {
    aiConversationCount: number;
    deleting: boolean;
    onDeleteConversations: () => void;
};

export default function PrivacyDataActions({
    aiConversationCount,
    deleting,
    onDeleteConversations,
}: PrivacyDataActionsProps) {
    return (
        <section className="privacy-card">
            <div className="privacy-card__heading">
                <div>
                    <h2>Kelola datamu</h2>
                    <p>
                        Unduh salinan data pribadimu atau hapus data yang tidak
                        lagi ingin disimpan.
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
                            Ekspor JSON berisi profil, preferensi, tugas,
                            check-in, screen time, dan riwayat AI. Kata sandi
                            dan token tidak disertakan.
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
                    <PrivacyDeleteAiDialog
                        disabled={aiConversationCount === 0}
                        deleting={deleting}
                        onConfirm={onDeleteConversations}
                    />
                </article>

                <article className="privacy-data-item">
                    <span>
                        <ShieldCheck aria-hidden="true" />
                    </span>
                    <div>
                        <strong>Hapus akun</strong>
                        <p>
                            Penghapusan akun memerlukan kata sandi dan akan
                            menghapus seluruh data terkait secara permanen.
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
    );
}
