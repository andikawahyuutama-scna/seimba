import { welcomeFeatures } from './welcome-constants';

export default function WelcomeFeaturesSection() {
    return (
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
                    Dirancang untuk memudahkan keseimbangan kegiatan digitalmu.
                </p>
            </div>
            <div className="feature-grid">
                {welcomeFeatures.map(
                    ({ icon: Icon, title, description, tone }, index) => (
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
    );
}