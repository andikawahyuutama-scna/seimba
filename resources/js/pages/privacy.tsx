import { Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import '../../css/dashboard.css';
import '../../css/privacy.css';
import PrivacyConsentList from '@/components/privacy/privacy-consent-list';
import PrivacyDataActions from '@/components/privacy/privacy-data-actions';
import { usePrivacy } from '@/components/privacy/use-privacy';
import SeimbaAccountMenu from '@/components/seimba-account-menu';
import SeimbaAiAssistant from '@/components/seimba-ai-assistant';
import SeimbaNotificationMenu from '@/components/seimba-notification-menu';
import SeimbaSidebar from '@/components/seimba-sidebar';
import type { PrivacyPageProps } from '@/types';

export default function PrivacyPage() {
    const page = usePage();
    const { consents, categories, aiConversationCount } =
        page.props as unknown as PrivacyPageProps;

    const [assistantOpen, setAssistantOpen] = useState(false);
    const {
        items,
        busyCategory,
        deleting,
        error,
        notice,
        toggleConsent,
        deleteConversations,
    } = usePrivacy(consents, aiConversationCount);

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

                        <PrivacyConsentList
                            items={items}
                            categories={categories}
                            busyCategory={busyCategory}
                            onToggleConsent={toggleConsent}
                        />

                        <PrivacyDataActions
                            aiConversationCount={aiConversationCount}
                            deleting={deleting}
                            onDeleteConversations={deleteConversations}
                        />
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
