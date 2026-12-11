import { ArrowDown } from 'lucide-react';

export default function WelcomeFooter() {
    return (
        <>
            <footer className="site-footer">
                <a className="footer-brand" href="#beranda">
                    SEIMBA
                </a>
                <span>• Rekomendasi kegiatan harian untuk tubuh sehatmu</span>
                <nav aria-label="Navigasi footer">
                    <a href="#fitur">Fitur</a>
                    <a href="#tentang">Tentang</a>
                </nav>
                <span className="copyright">© 2026 SEIMBA</span>
            </footer>
            <a
                className="back-to-top"
                href="#beranda"
                aria-label="Kembali ke atas"
            >
                <ArrowDown size={15} />
            </a>
        </>
    );
}
