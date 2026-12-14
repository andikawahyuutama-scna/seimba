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
                        Unduh salinan data akunmu, hapus riwayat percakapan AI,
                        atau buka pengaturan akun untuk menghapus akun beserta
                        data terkait secara permanen.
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
                            File JSON berisi data akun, preferensi, izin
                            privasi, check-in, tugas, screen time, aktivitas,
                            tantangan, taman, poin, rekomendasi, dan riwayat
                            percakapan AI. Kata sandi, token, dan kode keamanan
                            2FA tidak disertakan.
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
                                ? `${aiConversationCount} percakapan AI akan dihapus permanen. Data profil, tugas, dan preferensi tetap tersimpan.`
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
                            Perlu konfirmasi kata sandi. Akun dan seluruh data
                            terkait akan dihapus permanen dan tidak dapat
                            dipulihkan.
                        </p>
                    </div>
                    <Link
                        className="privacy-data-item__action is-danger"
                        href="/settings/profile"
                    >
                        Pengaturan akun
                        <ArrowUpRight aria-hidden="true" />
                    </Link>
                </article>
            </div>
        </section>
    );
}
