import { Link } from '@inertiajs/react';
import { HeartPulse, Sparkles } from 'lucide-react';

type Props = {
    startHref: string;
    displayedUserCount: string;
    hasRegisteredUsers: boolean;
};

export default function WelcomeHeroSection({
    startHref,
    displayedUserCount,
    hasRegisteredUsers,
}: Props) {
    return (
        <section className="hero-section" id="beranda">
            <div className="hero-copy" data-reveal="left">
                <span className="eyebrow eyebrow-peach">
                    <Sparkles size={12} /> Pendamping Kesehatan Harian
                </span>
                <h1>
                    Rekomendasi
                    <br />
                    Kegiatan Harian
                    <br />
                    Untuk Kesehatanmu
                </h1>
                <p className="hero-description">
                    Membantu pengguna membangun gaya hidup digital yang lebih
                    sehat, produktif, dan seimbang melalui pengelolaan
                    aktivitas, pemantauan kebiasaan digital, pengelolaan
                    rekomendasi, kesehatan, bantuan AI, dan gamifikasi.
                </p>
                <div className="hero-actions">
                    <Link href={startHref} className="button button-green">
                        <HeartPulse size={15} /> Mulai check-in sekarang
                    </Link>
                    <a href="#fitur" className="button button-light">
                        Pelajari fitur
                    </a>
                </div>
                <div className="hero-stats" aria-label="Statistik SEIMBA">
                    <div>
                        <strong>{displayedUserCount}</strong>
                        <span>Telah menggunakan</span>
                        {!hasRegisteredUsers && (
                            <small className="hero-stats-note">Data demo</small>
                        )}
                    </div>
                    <div>
                        <strong>7 Hari</strong>
                        <span>Pelacakan kebiasaan</span>
                    </div>
                    <div>
                        <strong>100%</strong>
                        <span>Rekomendasi personal</span>
                    </div>
                </div>
            </div>
            <div className="hero-visual" data-reveal="right">
                <img
                    src="/images/pictures.jpg"
                    alt="Momen tenang untuk memulai rutinitas harian yang lebih seimbang"
                />
                <div className="hero-caption">
                    <span className="caption-icon">
                        <HeartPulse size={17} />
                    </span>
                    <div>
                        <strong>
                            Sayang, lakukan kegiatan fisik yang menyenangkan
                        </strong>
                        <p>
                            Ritme kecil yang konsisten punya dampak besar untuk
                            tubuh dan pikiranmu.
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
