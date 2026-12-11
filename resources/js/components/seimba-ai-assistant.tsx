import { ArrowUp, Check, Leaf, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import '../../css/seimba-ai.css';

type Message = {
    id: number;
    author: 'assistant' | 'user';
    text: string;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    showLauncher?: boolean;
};

const initialMessages: Message[] = [
    {
        id: 1,
        author: 'assistant',
        text: 'Halo Nadia! Ada yang bisa saya bantu untuk menjaga energi dan target harianmu hari ini?',
    },
    {
        id: 2,
        author: 'user',
        text: 'Bisa bantu atur batas screen time harian saya?',
    },
    {
        id: 3,
        author: 'assistant',
        text: 'Tentu! Saat ini batasmu 2j 30m. Mau diturunkan ke 2j 00m atau tambah pengingat jeda layar?',
    },
];

const quickReplies = ['Turunkan ke 2j 00m', 'Aktifkan pengingat jeda'];

function getAssistantReply(message: string) {
    const normalized = message.toLowerCase();

    if (normalized.includes('turunkan')) {
        return 'Siap, batas screen time demo diatur menjadi 2j 00m. Kamu bisa menyesuaikannya lagi kapan saja.';
    }

    if (normalized.includes('pengingat') || normalized.includes('jeda')) {
        return 'Pengingat jeda layar demo aktif setiap 45 menit. Ingat untuk melihat jauh dan meregangkan badan.';
    }

    if (normalized.includes('energi') || normalized.includes('fokus')) {
        return 'Coba jeda singkat, minum air, lalu pilih satu tugas ringan. Sesuaikan target dengan energi yang kamu rasakan.';
    }

    return 'Aku siap membantu mengatur target harian, waktu layar, dan kebiasaan sehatmu. Ceritakan apa yang ingin kamu capai.';
}

export default function SeimbaAiAssistant({
    open,
    onOpenChange,
    showLauncher = true,
}: Props) {
    const [messages, setMessages] = useState(initialMessages);
    const [draft, setDraft] = useState('');
    const [showQuickReplies, setShowQuickReplies] = useState(true);
    const messageEnd = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (open) {
            messageEnd.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, open]);

    const sendMessage = (message: string) => {
        const text = message.trim();

        if (!text) {
            return;
        }

        setMessages((current) => [
            ...current,
            { id: Date.now(), author: 'user', text },
            {
                id: Date.now() + 1,
                author: 'assistant',
                text: getAssistantReply(text),
            },
        ]);
        setDraft('');
        setShowQuickReplies(false);
    };

    const submitMessage = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        sendMessage(draft);
    };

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

                        <div className="seimba-ai-drawer__messages">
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
                                    <p>{message.text}</p>
                                </div>
                            ))}

                            {showQuickReplies && (
                                <div className="seimba-ai-quick-replies">
                                    {quickReplies.map((reply) => (
                                        <button
                                            type="button"
                                            key={reply}
                                            onClick={() => sendMessage(reply)}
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
                                onChange={(event) =>
                                    setDraft(event.target.value)
                                }
                            />
                            <button
                                type="submit"
                                aria-label="Kirim pesan"
                                disabled={!draft.trim()}
                            >
                                {draft.trim() ? (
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
