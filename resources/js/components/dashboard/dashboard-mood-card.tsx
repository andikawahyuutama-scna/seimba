import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    Crosshair,
    Smile,
    Sparkles,
    Zap,
} from 'lucide-react';

type CheckInData = {
    mood: string;
    energy: number;
    focus: number;
    note?: string | null;
} | null;

export default function DashboardMoodCard({
    todayCheckIn,
}: {
    todayCheckIn: CheckInData;
}) {
    return (
        <section className="seimba-dashboard__mood" id="mood-energy">
            <div className="seimba-dashboard__card-heading">
                <div>
                    <h2>Mood & Energy</h2>
                    <p>Perhatikan kondisi dirimu</p>
                </div>
            </div>
            {todayCheckIn ? (
                <div className="seimba-dashboard__checkin-result">
                    <span className="seimba-dashboard__checkin-success">
                        <span>
                            <Check aria-hidden="true" />
                        </span>
                        <Sparkles aria-hidden="true" />
                    </span>
                    <strong>Check-in hari ini tercatat</strong>
                    <div className="seimba-dashboard__checkin-pills">
                        <span>
                            <Smile aria-hidden="true" />
                            Mood: {todayCheckIn.mood}
                        </span>
                        <span>
                            <Zap aria-hidden="true" />
                            Energi {todayCheckIn.energy}/5
                        </span>
                        <span>
                            <Crosshair aria-hidden="true" />
                            Fokus {todayCheckIn.focus}/5
                        </span>
                    </div>
                    {todayCheckIn.note && (
                        <p className="seimba-dashboard__checkin-note">
                            “{todayCheckIn.note}”
                        </p>
                    )}
                    <Link
                        href="/mood-energy"
                        className="seimba-dashboard__checkin is-saved"
                    >
                        Perbarui Check-in
                        <ArrowRight aria-hidden="true" />
                    </Link>
                </div>
            ) : (
                <div className="seimba-dashboard__checkin-empty">
                    <span>
                        <Smile aria-hidden="true" />
                    </span>
                    <strong>Belum ada check-in hari ini</strong>
                    <p>
                        Catat mood dan level energimu hari ini dalam hitungan
                        detik.
                    </p>
                    <Link
                        href="/mood-energy"
                        className="seimba-dashboard__checkin"
                    >
                        <Sparkles aria-hidden="true" />
                        Check-in Sekarang
                    </Link>
                </div>
            )}
        </section>
    );
}
