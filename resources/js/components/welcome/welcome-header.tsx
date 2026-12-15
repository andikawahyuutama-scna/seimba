import { Link } from '@inertiajs/react';
import { Leaf } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Props = {
    isAuthenticated: boolean;
};

const NAV_ITEMS = [
    { href: '#beranda', label: 'Home' },
    { href: '#fitur', label: 'Fitur' },
    { href: '#tentang', label: 'Tentang' },
];

export default function WelcomeHeader({ isAuthenticated }: Props) {
    const [activeHash, setActiveHash] = useState<string>(() => {
        if (typeof window !== 'undefined' && window.location.hash) {
            return window.location.hash;
        }
        return '#beranda';
    });

    const lockUntilRef = useRef<number>(0);

    useEffect(() => {
        const sections = NAV_ITEMS.map((item) => {
            const el = document.querySelector<HTMLElement>(item.href);
            return el ? { href: item.href, el } : null;
        }).filter(
            (item): item is { href: string; el: HTMLElement } => item !== null,
        );

        const handleScroll = () => {
            if (Date.now() < lockUntilRef.current || sections.length === 0) {
                return;
            }

            const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 40;

            if (atBottom) {
                setActiveHash(sections[sections.length - 1].href);
                return;
            }

            const threshold = window.scrollY + 150;
            let current = sections[0].href;

            for (const section of sections) {
                if (section.el.offsetTop <= threshold) {
                    current = section.href;
                }
            }

            setActiveHash(current);
        };

        const handleHashChange = () => {
            if (window.location.hash) {
                setActiveHash(window.location.hash);
            }
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('hashchange', handleHashChange);

        return () => {
            window.removeEventListener('scroll', handleScroll);
            window.removeEventListener('hashchange', handleHashChange);
        };
    }, []);

    const handleSelect = (href: string) => {
        setActiveHash(href);
        lockUntilRef.current = Date.now() + 800;
    };

    return (
        <header className="site-header">
            <a
                className="brand"
                href="#beranda"
                aria-label="SEIMBA, ke beranda"
                onClick={() => handleSelect('#beranda')}
            >
                <span className="brand-mark">
                    <Leaf size={17} strokeWidth={2.2} />
                </span>
                <span>SEIMBA</span>
            </a>
            <nav className="main-nav" aria-label="Navigasi utama">
                {NAV_ITEMS.map((item) => {
                    const isActive = activeHash === item.href;
                    return (
                        <a
                            key={item.href}
                            href={item.href}
                            className={isActive ? 'nav-active' : undefined}
                            aria-current={isActive ? 'page' : undefined}
                            onClick={() => handleSelect(item.href)}
                        >
                            {item.label}
                        </a>
                    );
                })}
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
