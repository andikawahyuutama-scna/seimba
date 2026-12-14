import { Link } from '@inertiajs/react';
import { Bell } from 'lucide-react';

export default function NotificationEmptyState() {
    return (
        <section className="notifications-page__empty">
            <span>
                <Bell aria-hidden="true" />
            </span>
            <h2>Belum ada notifikasi</h2>
            <p>
                Aktifkan Notifikasi dan Pengingat pintar di Profil agar
                pengingat tugas, check-in harian, dan kebiasaan digital muncul
                di sini.
            </p>
            <Link className="notifications-page__empty-link" href="/profile">
                Atur notifikasi di Profil
            </Link>
        </section>
    );
}
