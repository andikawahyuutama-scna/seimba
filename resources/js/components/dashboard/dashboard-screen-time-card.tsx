export default function DashboardScreenTimeCard() {
    return (
        <section
            className="seimba-dashboard__card seimba-dashboard__screen"
            id="digital-detox"
        >
            <div className="seimba-dashboard__card-heading">
                <div>
                    <h2>Ringkasan screen time</h2>
                    <p>Pemakaian layar hari ini</p>
                </div>
                <span className="seimba-dashboard__screen-change">
                    -15% vs kemarin
                </span>
            </div>
            <div className="seimba-dashboard__screen-total">
                <strong>4j 15m</strong>
                <small>Batas: 6j 00m</small>
            </div>
            <div
                className="seimba-dashboard__screen-bar"
                aria-label="Pemakaian layar 4 jam 15 menit dari batas 6 jam"
            >
                <i className="productive" />
                <i className="communication" />
                <i className="entertainment" />
            </div>
            <div className="seimba-dashboard__screen-legend">
                <span>
                    <i className="productive" />
                    Produktif <strong>2j 45m</strong>
                </span>
                <span>
                    <i className="communication" />
                    Komunikasi <strong>50m</strong>
                </span>
                <span>
                    <i className="entertainment" />
                    Hiburan <strong>40m</strong>
                </span>
            </div>
        </section>
    );
}
