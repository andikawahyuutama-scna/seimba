import { Link } from '@inertiajs/react';
import { Leaf } from 'lucide-react';

type Props = {
    isAuthenticated: boolean;
};

export default function WelcomeHeader({ isAuthenticated }: Props) {
    return (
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
                {isAuthenticated ? (
                    <Link
                        href="/mood-energy"
                        className="button button-green button-small"
                    >
                        Dashboard
                    </Link>
                ) : (
                    <Link
                        href="/login"
                        className="button button-green button-small"
                    >
                        Masuk
                    </Link>
                )}
            </div>
        </header>
    );
}
