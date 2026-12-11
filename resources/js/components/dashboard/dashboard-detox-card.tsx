import { Trophy } from 'lucide-react';

export default function DashboardDetoxCard() {
    return (
        <section className="seimba-dashboard__card seimba-dashboard__challenges">
            <div className="seimba-dashboard__card-heading">
                <div>
                    <h2>Digital Detox Quest</h2>
                    <p>Tantangan kebiasaan digital</p>
                </div>
                <Trophy aria-hidden="true" />
            </div>
            <article className="seimba-dashboard__challenge">
                <div>
                    <strong>Take a Short Break</strong>
                    <span>2 / 3 sesi</span>
                </div>
                <div className="seimba-dashboard__progress">
                    <i style={{ width: '86%' }} />
                </div>
                <p>10 menit • +20 poin</p>
            </article>
            <article className="seimba-dashboard__challenge">
                <div>
                    <strong>Focus Session</strong>
                    <span>1 / 2 sesi</span>
                </div>
                <div className="seimba-dashboard__progress">
                    <i style={{ width: '71%' }} />
                </div>
                <p>25 menit • +40 poin</p>
            </article>
        </section>
    );
}
