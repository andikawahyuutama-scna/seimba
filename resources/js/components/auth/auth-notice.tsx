import { CheckCircle2, X } from 'lucide-react';
import { useState } from 'react';

type Props = {
    title: string;
    message: string;
};

export default function AuthNotice({ title, message }: Props) {
    const [visible, setVisible] = useState(true);

    if (!visible) {
        return null;
    }

    return (
        <div
            className="seimba-auth__notice"
            role="status"
            aria-live="polite"
            aria-label={title}
        >
            <span className="seimba-auth__notice-icon">
                <CheckCircle2 aria-hidden="true" />
            </span>
            <div className="seimba-auth__notice-copy">
                <strong>{title}</strong>
                <p>{message}</p>
            </div>
            <button
                className="seimba-auth__notice-dismiss"
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() => setVisible(false)}
            >
                <X aria-hidden="true" />
            </button>
        </div>
    );
}
