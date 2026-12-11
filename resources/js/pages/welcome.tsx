import { Head, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import '../../css/landing.css';
import { demoUserCount } from '@/components/welcome/welcome-constants';
import WelcomeCtaSection from '@/components/welcome/welcome-cta-section';
import WelcomeFeaturesSection from '@/components/welcome/welcome-features-section';
import WelcomeFooter from '@/components/welcome/welcome-footer';
import WelcomeHabitsSection from '@/components/welcome/welcome-habits-section';
import WelcomeHeader from '@/components/welcome/welcome-header';
import WelcomeHeroSection from '@/components/welcome/welcome-hero-section';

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
                <WelcomeHeader isAuthenticated={Boolean(auth.user)} />

                <main>
                    <WelcomeHeroSection
                        startHref={startHref}
                        displayedUserCount={displayedUserCount}
                        hasRegisteredUsers={hasRegisteredUsers}
                    />
                    <WelcomeFeaturesSection />
                    <WelcomeHabitsSection />
                    <WelcomeCtaSection startHref={startHref} />
                </main>

                <WelcomeFooter />
            </div>
        </>
    );
}
