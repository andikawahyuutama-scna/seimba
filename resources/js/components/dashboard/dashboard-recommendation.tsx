import { Sparkles } from 'lucide-react';

export default function DashboardRecommendation() {
    return (
        <section className="seimba-dashboard__recommendation" id="ai-assistant">
            <img src="/images/seimba_ilustrasi_pengingat_pagi.jpeg" alt="" />
            <div>
                <span className="seimba-dashboard__eyebrow">
                    REKOMENDASI PERSONAL
                </span>
                <h2>
                    Tutup sisa 1.760 langkah dengan jalan santai 15 menit sore
                    ini.
                </h2>
                <p>
                    Berdasarkan energi Anda di level 4/5 dan waktu layar 4j 15m
                    hari ini, bergerak ringan akan membantu menyegarkan fokus.
                </p>
                <a href="#task-planner">
                    <Sparkles aria-hidden="true" />
                    Mulai sesi 15 menit
                </a>
            </div>
        </section>
    );
}
