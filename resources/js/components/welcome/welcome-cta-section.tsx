import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';

export default function WelcomeCtaSection({
    startHref,
}: {
    startHref: string;
}) {
    return (
        <section className="cta-section">
            <div>
                <h2>
                    Siap memulai hari yang lebih
                    <br className="desktop-break" /> seimbang bersama SEIMBA?
                </h2>
                <p>
                    Mulai gerakan dan temukan rekomendasi aktivitas maupun saran
                    untuk kegiatan harianmu.
                </p>
            </div>
            <Link
                href={startHref}
                className="button button-white"
                data-reveal="right"
            >
                Mulai perjalanan sekarang <ArrowRight size={14} />
            </Link>
        </section>
    );
}
