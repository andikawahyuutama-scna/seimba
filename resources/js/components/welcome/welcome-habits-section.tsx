import { Check } from 'lucide-react';
import { welcomeHabits } from './welcome-constants';

export default function WelcomeHabitsSection() {
    return (
        <section className="habits-section" id="tentang">
            <div className="habits-intro" data-reveal="left">
                <span className="eyebrow eyebrow-green">TENTANG SEIMBA</span>
                <h2>
                    Kebiasaan kecil yang konsisten mengalahkan resolusi
                    ekstrem.
                </h2>
                <p>
                    Platform digital yang membantu masyarakat menciptakan kehidupan
                    yang lebih seimbang dengan memanfaatkan teknologi,
                    kecerdasan buatan, dan personalisasi.
                </p>
            </div>
            <div className="habit-list">
                {welcomeHabits.map((habit) => (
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
    );
}