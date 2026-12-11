import { Link } from '@inertiajs/react';
import { Check, CircleCheck, Droplets } from 'lucide-react';

export default function GardenRewardsCard() {
    return (
        <section className="seimba-garden__rewards-card">
            <div className="seimba-garden__section-heading">
                <div>
                    <h2>Reward system</h2>
                    <p>Poin tumbuh dari langkah kecil sehari-hari.</p>
                </div>
            </div>
            <ul>
                <li>
                    <span>
                        <CircleCheck aria-hidden="true" />
                    </span>
                    <p>
                        <strong>Mood & Energy</strong>
                        Catat kondisi harianmu
                    </p>
                    <b>+10 Poin</b>
                </li>
                <li>
                    <span>
                        <Check aria-hidden="true" />
                    </span>
                    <p>
                        <strong>Smart Task Planner</strong>
                        Tuntaskan tugas prioritas
                    </p>
                    <b>+25 Poin</b>
                </li>
                <li>
                    <span>
                        <Droplets aria-hidden="true" />
                    </span>
                    <p>
                        <strong>Rawat taman</strong>
                        Gunakan poin untuk mendorong pertumbuhan
                    </p>
                    <b>-30 Poin</b>
                </li>
            </ul>
            <div className="seimba-garden__reward-links">
                <Link href="/mood-energy">Buat refleksi</Link>
                <Link href="/task-planner">Lihat tugas</Link>
            </div>
        </section>
    );
}
