type DetoxHistoryItem = {
    id: number | string;
    challengeTitle: string;
    timeLabel: string;
    points: number;
};

export default function DetoxHistoryPanel({
    items,
}: {
    items: DetoxHistoryItem[];
}) {
    return (
        <section className="digital-detox__history-panel">
            <header>
                <h2>Riwayat tantangan</h2>
                <span>Terbaru</span>
            </header>
            <ul>
                {items.length === 0 ? (
                    <li>
                        <p>
                            <strong>Belum ada riwayat</strong>
                            <span>Selesaikan tantangan pertamamu.</span>
                        </p>
                    </li>
                ) : (
                    items.slice(0, 4).map((item) => (
                        <li key={item.id}>
                            <p>
                                <strong>{item.challengeTitle}</strong>
                                <span>{item.timeLabel}</span>
                            </p>
                            <b>+{item.points} Poin</b>
                        </li>
                    ))
                )}
            </ul>
        </section>
    );
}
