import {
    ArrowUp,
    Check,
    History,
    Leaf,
    Loader2,
    Plus,
    RefreshCw,
    ShieldAlert,
    ShieldCheck,
    Sparkles,
    Trash2,
    X,
} from 'lucide-react';
import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from 'react';
import '../../css/seimba-ai.css';
import {
    aiApi,
    AiApiError,
    type AiConsent,
    type AiConversationSummary,
    type AiMessage,
} from '@/components/ai/ai-api';

type Message = {
    id: number;
    author: 'assistant' | 'user';
    text: string;
    fallback?: boolean;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    showLauncher?: boolean;
};

const quickReplies = [
    'Bantu aku refleksi hari ini',
    'Bantu prioritaskan tugas',
    'Jelaskan rekomendasiku',
];

function toMessage(message: AiMessage): Message {
    return {
        id: message.id,
        author: message.role === 'user' ? 'user' : 'assistant',
        text: message.content,
        fallback: message.fallback,
    };
}

function errorMessage(error: unknown): string {
    if (error instanceof AiApiError) {
        return error.message;
    }

    return 'Tidak dapat menghubungi layanan AI. Periksa koneksimu lalu coba lagi.';
}

export default function SeimbaAiAssistant({
    open,
    onOpenChange,
    showLauncher = true,
}: Props) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [conversations, setConversations] = useState<AiConversationSummary[]>(
        [],
    );
    const [consents, setConsents] = useState<AiConsent[]>([]);
    const [activeConversationId, setActiveConversationId] = useState<
        number | null
    >(null);
    const [draft, setDraft] = useState('');
    const [showQuickReplies, setShowQuickReplies] = useState(true);
    const [showHistory, setShowHistory] = useState(false);
    const [consentOpen, setConsentOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [consentBusy, setConsentBusy] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [lastAttempt, setLastAttempt] = useState<string | null>(null);
    const [maxMessageLength, setMaxMessageLength] = useState(1200);
    const messageEnd = useRef<HTMLDivElement>(null);
    const initialized = useRef(false);

    const loadConversation = useCallback(async (conversationId: number) => {
        setLoading(true);
        setError(null);

        try {
            const response = await aiApi.show(conversationId);
            setActiveConversationId(conversationId);
            setMessages(response.conversation.messages.map(toMessage));
            setMaxMessageLength(response.limits.maxMessageLength);
            setShowQuickReplies(response.conversation.messages.length === 0);
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, []);

    const loadInitial = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await aiApi.list();
            setConversations(response.conversations);
            setConsents(response.consents);
            setMaxMessageLength(response.limits.maxMessageLength);

            if (response.conversations.length > 0) {
                const first = response.conversations[0];
                const detail = await aiApi.show(first.id);
                setActiveConversationId(first.id);
                setMessages(detail.conversation.messages.map(toMessage));
                setShowQuickReplies(detail.conversation.messages.length === 0);
            } else {
                setMessages([]);
                setActiveConversationId(null);
                setShowQuickReplies(true);
            }
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (open && !initialized.current) {
            initialized.current = true;
            void loadInitial();
        }
    }, [open, loadInitial]);

    useEffect(() => {
        if (open) {
            messageEnd.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, open, sending, error]);

    const upsertConversation = (conversation: AiConversationSummary) => {
        setConversations((current) => [
            conversation,
            ...current.filter((item) => item.id !== conversation.id),
        ]);
    };

    const startNewConversation = () => {
        if (sending) {
            return;
        }

        setActiveConversationId(null);
        setMessages([]);
        setDraft('');
        setError(null);
        setLastAttempt(null);
        setShowQuickReplies(true);
        setShowHistory(false);
    };

    const sendMessage = async (message: string) => {
        const text = message.trim();

        if (!text || sending) {
            return;
        }

        if (text.length > maxMessageLength) {
            setError(
                `Pesan terlalu panjang. Maksimal ${maxMessageLength} karakter.`,
            );
            return;
        }

        const optimisticId = -Date.now();
        setMessages((current) => [
            ...current,
            { id: optimisticId, author: 'user', text },
        ]);
        setDraft('');
        setShowQuickReplies(false);
        setSending(true);
        setError(null);
        setLastAttempt(null);

        try {
            let conversationId = activeConversationId;

            if (conversationId === null) {
                const created = await aiApi.create(text.slice(0, 60));
                conversationId = created.conversation.id;
                setActiveConversationId(conversationId);
                upsertConversation(created.conversation);
            }

            const response = await aiApi.send(conversationId, text);

            setMessages((current) => [
                ...current.filter((item) => item.id !== optimisticId),
                toMessage(response.userMessage),
                toMessage(response.assistantMessage),
            ]);
            upsertConversation(response.conversation);
        } catch (requestError) {
            setMessages((current) =>
                current.filter((item) => item.id !== optimisticId),
            );
            setDraft(text);
            setError(errorMessage(requestError));
            setLastAttempt(text);
        } finally {
            setSending(false);
        }
    };

    const retry = () => {
        if (lastAttempt === null) {
            return;
        }

        const attempt = lastAttempt;
        setLastAttempt(null);
        void sendMessage(attempt);
    };

    const selectConversation = async (conversationId: number) => {
        if (sending) {
            return;
        }

        setShowHistory(false);
        await loadConversation(conversationId);
    };

    const deleteConversation = async (conversationId: number) => {
        if (deletingId !== null) {
            return;
        }

        setDeletingId(conversationId);
        setError(null);

        try {
            await aiApi.remove(conversationId);
            const remaining = conversations.filter(
                (conversation) => conversation.id !== conversationId,
            );
            setConversations(remaining);

            if (activeConversationId === conversationId) {
                setMessages([]);
                setActiveConversationId(null);
                setShowQuickReplies(true);

                if (remaining.length > 0) {
                    await loadConversation(remaining[0].id);
                }
            }
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setDeletingId(null);
        }
    };

    const updateConsent = async (category: string, isAllowed: boolean) => {
        if (consentBusy !== null) {
            return;
        }

        setConsentBusy(category);
        setError(null);

        try {
            const response = await aiApi.updateConsent(category, isAllowed);
            setConsents(response.consents);
        } catch (requestError) {
            setError(errorMessage(requestError));
        } finally {
            setConsentBusy(null);
        }
    };

    const submitMessage = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void sendMessage(draft);
    };

    const hasConsent = consents.some((consent) => consent.allowed);

    return (
        <>
            {showLauncher && (
                <div className="seimba-ai-launcher">
                    <div className="seimba-ai-launcher__prompt">
                        Butuh bantuan atur target hari ini?
                        <Sparkles aria-hidden="true" />
                    </div>
                    <button
                        className="seimba-ai-launcher__button"
                        type="button"
                        onClick={() => onOpenChange(true)}
                    >
                        <Sparkles aria-hidden="true" />
                        Tanya SEIMBA AI
                    </button>
                </div>
            )}

            {open && (
                <div
                    className="seimba-ai-overlay"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            onOpenChange(false);
                        }
                    }}
                >
                    <aside
                        className="seimba-ai-drawer"
                        aria-label="Obrolan SEIMBA AI"
                        role="dialog"
                        aria-modal="true"
                    >
                        <header className="seimba-ai-drawer__header">
                            <div>
                                <span className="seimba-ai-drawer__title">
                                    <Sparkles aria-hidden="true" />
                                    Seimba AI
                                </span>
                                <p>
                                    Asisten pribadi untuk menjaga keseimbangan
                                    energi, fokus, dan target harian Anda.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="seimba-ai-drawer__close"
                                aria-label="Tutup obrolan"
                                onClick={() => onOpenChange(false)}
                            >
                                <X aria-hidden="true" />
                            </button>
                        </header>

                        <div className="seimba-ai-drawer__toolbar">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowHistory((current) => !current)
                                }
                                aria-expanded={showHistory}
                            >
                                <History aria-hidden="true" />
                                Riwayat ({conversations.length})
                            </button>
                            <button
                                type="button"
                                onClick={startNewConversation}
                            >
                                <Plus aria-hidden="true" />
                                Baru
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setConsentOpen((current) => !current)
                                }
                                aria-expanded={consentOpen}
                            >
                                <ShieldCheck aria-hidden="true" />
                                Privasi
                            </button>
                        </div>

                        {showHistory && (
                            <div className="seimba-ai-history">
                                <div className="seimba-ai-history__heading">
                                    <span>Riwayat percakapan</span>
                                    <b>{conversations.length}</b>
                                </div>

                                {conversations.length === 0 ? (
                                    <p className="seimba-ai-history__empty">
                                        Belum ada percakapan tersimpan.
                                    </p>
                                ) : (
                                    <ul>
                                        {conversations.map((conversation) => (
                                            <li
                                                key={conversation.id}
                                                className={
                                                    conversation.id ===
                                                    activeConversationId
                                                        ? 'is-active'
                                                        : undefined
                                                }
                                            >
                                                <button
                                                    type="button"
                                                    className="seimba-ai-history__open"
                                                    onClick={() =>
                                                        void selectConversation(
                                                            conversation.id,
                                                        )
                                                    }
                                                >
                                                    <strong>
                                                        {conversation.title}
                                                    </strong>
                                                    <span>
                                                        {
                                                            conversation.messageCount
                                                        }{' '}
                                                        pesan
                                                        {conversation.lastMessage
                                                            ? ` · ${conversation.lastMessage}`
                                                            : ''}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="seimba-ai-history__delete"
                                                    aria-label={`Hapus ${conversation.title}`}
                                                    disabled={
                                                        deletingId ===
                                                        conversation.id
                                                    }
                                                    onClick={() =>
                                                        void deleteConversation(
                                                            conversation.id,
                                                        )
                                                    }
                                                >
                                                    {deletingId ===
                                                    conversation.id ? (
                                                        <Loader2
                                                            className="seimba-ai-spin"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <Trash2 aria-hidden="true" />
                                                    )}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}

                        {!hasConsent && !consentOpen && (
                            <div className="seimba-ai-consent-banner">
                                <ShieldAlert aria-hidden="true" />
                                <p>
                                    AI belum diizinkan memakai data pribadimu.
                                    Jawaban tetap bisa diberikan, tetapi belum
                                    dipersonalisasi.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setConsentOpen(true)}
                                >
                                    Atur izin
                                </button>
                            </div>
                        )}

                        {consentOpen && (
                            <div className="seimba-ai-consent-panel">
                                <div className="seimba-ai-consent-panel__heading">
                                    <span>Izin data untuk AI</span>
                                    <ShieldCheck aria-hidden="true" />
                                </div>
                                <p>
                                    Semua data ditolak secara default. Aktifkan
                                    hanya kategori yang boleh dipakai sebagai
                                    konteks jawaban.
                                </p>
                                <div className="seimba-ai-consent-list">
                                    {consents.map((consent) => (
                                        <label key={consent.category}>
                                            <input
                                                type="checkbox"
                                                checked={consent.allowed}
                                                disabled={
                                                    consentBusy ===
                                                    consent.category
                                                }
                                                onChange={(event) =>
                                                    void updateConsent(
                                                        consent.category,
                                                        event.target.checked,
                                                    )
                                                }
                                            />
                                            <span>{consent.label}</span>
                                            <b>
                                                {consent.allowed
                                                    ? 'Diizinkan'
                                                    : 'Ditolak'}
                                            </b>
                                        </label>
                                    ))}
                                </div>
                                <small>
                                    Konteks data tidak disimpan di riwayat
                                    percakapan.
                                </small>
                            </div>
                        )}

                        <div className="seimba-ai-drawer__messages">
                            {loading && (
                                <div className="seimba-ai-status">
                                    <Loader2
                                        className="seimba-ai-spin"
                                        aria-hidden="true"
                                    />
                                    Memuat percakapan...
                                </div>
                            )}

                            {!loading && messages.length === 0 && (
                                <div className="seimba-ai-empty">
                                    <span>
                                        <Sparkles aria-hidden="true" />
                                    </span>
                                    <strong>
                                        Mulai obrolan dengan Seimba AI
                                    </strong>
                                    <p>
                                        Ceritakan kondisimu hari ini atau pilih
                                        salah satu topik di bawah.
                                    </p>
                                </div>
                            )}

                            {messages.map((message) => (
                                <div
                                    className={`seimba-ai-message seimba-ai-message--${message.author}`}
                                    key={message.id}
                                >
                                    {message.author === 'assistant' && (
                                        <span className="seimba-ai-message__avatar">
                                            <Leaf aria-hidden="true" />
                                        </span>
                                    )}
                                    <p>
                                        {message.text}
                                        {message.fallback && (
                                            <span className="seimba-ai-message__fallback">
                                                Mode terbatas
                                            </span>
                                        )}
                                    </p>
                                </div>
                            ))}

                            {sending && (
                                <div className="seimba-ai-message seimba-ai-message--assistant">
                                    <span className="seimba-ai-message__avatar">
                                        <Leaf aria-hidden="true" />
                                    </span>
                                    <p className="seimba-ai-typing">
                                        Seimba AI sedang menulis
                                        <span>.</span>
                                        <span>.</span>
                                        <span>.</span>
                                    </p>
                                </div>
                            )}

                            {error && (
                                <div className="seimba-ai-error" role="alert">
                                    <p>{error}</p>
                                    {lastAttempt !== null && (
                                        <button type="button" onClick={retry}>
                                            <RefreshCw aria-hidden="true" />
                                            Coba lagi
                                        </button>
                                    )}
                                </div>
                            )}

                            {showQuickReplies &&
                                !loading &&
                                messages.length === 0 && (
                                    <div className="seimba-ai-quick-replies">
                                        {quickReplies.map((reply) => (
                                            <button
                                                type="button"
                                                key={reply}
                                                onClick={() =>
                                                    void sendMessage(reply)
                                                }
                                                disabled={sending}
                                            >
                                                {reply}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            <div ref={messageEnd} />
                        </div>

                        <form
                            className="seimba-ai-drawer__composer"
                            onSubmit={submitMessage}
                        >
                            <input
                                aria-label="Tulis pesan untuk Seimba AI"
                                placeholder="Tulis pesan untuk Seimba AI..."
                                value={draft}
                                maxLength={maxMessageLength}
                                onChange={(event) =>
                                    setDraft(event.target.value)
                                }
                            />
                            <button
                                type="submit"
                                aria-label="Kirim pesan"
                                disabled={!draft.trim() || sending}
                            >
                                {sending ? (
                                    <Loader2
                                        className="seimba-ai-spin"
                                        aria-hidden="true"
                                    />
                                ) : draft.trim() ? (
                                    <ArrowUp aria-hidden="true" />
                                ) : (
                                    <Check aria-hidden="true" />
                                )}
                            </button>
                        </form>
                    </aside>
                </div>
            )}
        </>
    );
}
