import { Sparkles } from 'lucide-react';

export type DashboardRecommendationItem = {
    id: number;
    type?: string | null;
    title: string;
    message: string;
    rationale?: string | null;
    priority?: string | null;
    priorityLabel?: string | null;
};

export default function DashboardRecommendation({
    recommendation,
}: {
    recommendation: DashboardRecommendationItem | null;
}) {
    const href =
        recommendation?.type === 'check_in'
            ? '#mood-energy'
            : recommendation?.type === 'screen_time'
              ? '#digital-detox'
              : '#task-planner';
    const actionLabel =
        recommendation?.type === 'check_in'
            ? 'Catat check-in'
            : recommendation?.type === 'rest'
              ? 'Lihat mood & energy'
              : 'Buka langkah berikutnya';

    return (
        <section className="seimba-dashboard__recommendation" id="ai-assistant">
            <img src="/images/seimba_ilustrasi_pengingat_pagi.jpeg" alt="" />
            <div>
                <span className="seimba-dashboard__eyebrow">
                    REKOMENDASI PERSONAL
                </span>
                {recommendation ? (
                    <>
                        <h2>{recommendation.title}</h2>
                        <p>{recommendation.message}</p>
                        <a
                            href={href}
                            title={recommendation.rationale ?? undefined}
                        >
                            <Sparkles aria-hidden="true" />
                            {actionLabel}
                        </a>
                    </>
                ) : (
                    <>
                        <h2>Belum ada rekomendasi personal hari ini.</h2>
                        <p>
                            Lengkapi check-in mood dan energi agar mesin
                            rekomendasi dapat menyusun langkah yang sesuai
                            dengan kondisimu.
                        </p>
                        <a href="#mood-energy">
                            <Sparkles aria-hidden="true" />
                            Check-in sekarang
                        </a>
                    </>
                )}
            </div>
        </section>
    );
}
