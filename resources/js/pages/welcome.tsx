import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowRight,
    BarChart3,
    BellRing,
    Brain,
    Check,
    HeartPulse,
    Leaf,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { useEffect } from 'react';
import '../../css/landing.css';

const features = [
    {
        icon: HeartPulse,
        title: 'Self-care Garden',
        description:
            'Kenali pola kebiasaan dan perasaanmu, lalu temukan aktivitas sederhana yang membuat harimu terasa lebih nyaman.',
        tone: 'mint',
    },
    {
        icon: Brain,
        title: 'Mood & Energy Check-In',
        description:
            'Catat suasana hati dan energimu setiap 1–5 skala dengan satu sentuhan, mengenali naik-turunnya kebiasaan membantumu.',
        tone: 'peach',
    },
    {
        icon: ShieldCheck,
        title: 'Digital Detox Quest',
        description:
            'Pilih tantangan kecil di gadget untuk menenangkan kebiasaan digital yang lebih sehat.',
        tone: 'blue',
    },
    {
        icon: BellRing,
        title: 'Smart Task Planner',
        description:
            'Mengatur waktu istirahat dengan satu sentuhan dan mengikuti kebiasaan dengan mudah dan terarah.',
        tone: 'lavender',
    },
    {
        icon: BarChart3,
        title: 'Personal Insight Report',
        description:
            'Laporan yang memberikan gambaran mengenai perkembangan kebiasaan pengguna.',
        tone: 'sage',
    },
];

const habits = [
    {
        title: 'Check-in kondisi diri dalam 30 detik',
        description:
            'Pilih suasana hati dan level energimu pada pagi atau sore hari.',
    },
    {
        title: 'Terima rekomendasi kegiatan yang pas',
        description:
            'Sistem menyesuaikan jadwal tidur, hidrasi, aktivitas, serta waktu istirahat.',
    },
    {
        title: 'Rayakan konsistensi mingguan',
        description:
            'Pantau statistik kebiasaan 7 hari dan temukan kebiasaan ringan yang tepat untukmu.',
    },
];

const demoUserCount = '300+';

export default function Welcome() {
    const { auth, userCount } = usePage<{ userCount: number | null }>().props;
    const startHref = auth.user ? '/mood-energy' : '/register';
    const hasRegisteredUsers = userCount !== null && userCount > 0;
    const displayedUserCount = hasRegisteredUsers
        ? new Intl.NumberFormat('id-ID').format(userCount)
        : demoUserCount;

    useEffect(() => {
        const revealElements = document.querySelectorAll<HTMLElement>(
            '.landing-page [data-reveal]',
        );
        const showAll = () => {
            revealElements.forEach((element) =>
                element.classList.add('reveal-visible'),
            );
        };

        if (
            window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            !('IntersectionObserver' in window)
        ) {
            showAll();

            return;
        }

        const observer = new IntersectionObserver(
            (entries, currentObserver) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('reveal-visible');
                        currentObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
        );

        revealElements.forEach((element) => {
            element.classList.add('reveal-pending');
            observer.observe(element);
        });

        return () => observer.disconnect();
    }, []);

    return (
        <>
            <Head title="SEIMBA — Kesehatan yang seimbang" />
            <div className="landing-page">
                <header className="site-header">
                    <a
                        className="brand"
                        href="#beranda"
                        aria-label="SEIMBA, ke beranda"
                    >
                        <span className="brand-mark">
                            <Leaf size={17} strokeWidth={2.2} />
                        </span>
                        <span>SEIMBA</span>
                    </a>
                    <nav className="main-nav" aria-label="Navigasi utama">
                        <a className="nav-active" href="#beranda">
                            Home
                        </a>
                        <a href="#fitur">Fitur</a>
                        <a href="#tentang">Tentang</a>
                    </nav>
                    <div className="header-action">
                        {auth.user ? (
                            <Link
                                href="/mood-energy"
                                className="button button-green button-small"
                            >
                                Dashboard
                            </Link>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="button button-green button-small"
                                >
                                    Masuk
                                </Link>
                            </>
                        )}
                    </div>
                </header>

                <main>
                    <section className="hero-section" id="beranda">
                        <div className="hero-copy" data-reveal="left">
                            <span className="eyebrow eyebrow-peach">
                                <Sparkles size={12} /> Pendamping Kesehatan
                                Harian
                            </span>
                            <h1>
                                Rekomendasi
                                <br />
                                Kegiatan Harian
                                <br />
                                Untuk Kesehatanmu
                            </h1>
                            <p className="hero-description">
                                Membantu pengguna membangun gaya hidup digital
                                yang lebih sehat, produktif, dan seimbang
                                melalui pengelolaan aktivitas, pemantauan
                                kebiasaan digital, pengelolaan rekomendasi,
                                kesehatan, bantuan AI, dan gamifikasi.
                            </p>
                            <div className="hero-actions">
                                <Link
                                    href={startHref}
                                    className="button button-green"
                                >
                                    <HeartPulse size={15} /> Mulai check-in
                                    sekarang
                                </Link>
                                <a
                                    href="#fitur"
                                    className="button button-light"
                                >
                                    Pelajari fitur
                                </a>
                            </div>
                            <div
                                className="hero-stats"
                                aria-label="Statistik SEIMBA"
                            >
                                <div>
                                    <strong>{displayedUserCount}</strong>
                                    <span>Telah menggunakan</span>
                                    {!hasRegisteredUsers && (
                                        <small className="hero-stats-note">
                                            Data demo
                                        </small>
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
                                        Sayang, lakukan kegiatan fisik yang
                                        menyenangkan
                                    </strong>
                                    <p>
                                        Ritme kecil yang konsisten punya dampak
                                        besar untuk tubuh dan pikiranmu.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="features-section" id="fitur">
                        <div className="section-heading" data-reveal>
                            <div>
                                <span className="eyebrow eyebrow-green">
                                    FITUR UNGGULAN SEIMBA
                                </span>
                                <h2>
                                    Semua sinyal kesehatan harianmu
                                    <br />
                                    dalam satu pandangan yang tenang.
                                </h2>
                            </div>
                            <p>
                                Dirancang untuk memudahkan keseimbangan kegiatan
                                digitalmu.
                            </p>
                        </div>
                        <div className="feature-grid">
                            {features.map(
                                (
                                    { icon: Icon, title, description, tone },
                                    index,
                                ) => (
                                    <article
                                        className={`feature-card feature-card-${index + 1}`}
                                        key={title}
                                        data-reveal
                                    >
                                        <div className={`feature-icon ${tone}`}>
                                            <Icon size={17} />
                                        </div>
                                        <span className="feature-number">
                                            0{index + 1}
                                        </span>
                                        <h3>{title}</h3>
                                        <p>{description}</p>
                                    </article>
                                ),
                            )}
                        </div>
                    </section>

                    <section className="habits-section" id="tentang">
                        <div className="habits-intro" data-reveal="left">
                            <span className="eyebrow eyebrow-green">
                                TENTANG SEIMBA
                            </span>
                            <h2>
                                Kebiasaan kecil yang konsisten mengalahkan
                                resolusi ekstrem.
                            </h2>
                            <p>
                                Platform digital yang membantu masyarakat
                                menciptakan kehidupan yang lebih seimbang dengan
                                memanfaatkan teknologi, kecerdasan buatan, dan
                                personalisasi.
                            </p>
                        </div>
                        <div className="habit-list">
                            {habits.map((habit) => (
                                <article
                                    className="habit-item"
                                    key={habit.title}
                                    data-reveal
                                >
                                    <span className="habit-check">
                                        <Check size={13} />
                                    </span>
                                    <div data-reveal="left">
                                        <h3>{habit.title}</h3>
                                        <p>{habit.description}</p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className="cta-section">
                        <div>
                            <h2>
                                Siap memulai hari yang lebih
                                <br className="desktop-break" /> seimbang
                                bersama SEIMBA?
                            </h2>
                            <p>
                                Mulai gerakan dan temukan rekomendasi aktivitas
                                maupun saran untuk kegiatan harianmu.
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
                </main>

                <footer className="site-footer">
                    <a className="footer-brand" href="#beranda">
                        SEIMBA
                    </a>
                    <span>
                        • Rekomendasi kegiatan harian untuk tubuh sehatmu
                    </span>
                    <nav aria-label="Navigasi footer">
                        <a href="#fitur">Fitur</a>
                        <a href="#tentang">Tentang</a>
                    </nav>
                    <span className="copyright">© 2025 SEIMBA</span>
                </footer>
                <a
                    className="back-to-top"
                    href="#beranda"
                    aria-label="Kembali ke atas"
                >
                    <ArrowDown size={15} />
                </a>
            </div>
        </>
    );
}
