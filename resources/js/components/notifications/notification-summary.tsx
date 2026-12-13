type NotificationSummaryProps = {
    unreadCount: number;
    allTotal: number;
};

export default function NotificationSummary({
    unreadCount,
    allTotal,
}: NotificationSummaryProps) {
    return (
        <div className="notifications-page__summary">
            <div>
                <strong>{unreadCount}</strong>
                <span>belum dibaca</span>
            </div>
            <div>
                <strong>{allTotal}</strong>
                <span>total notifikasi</span>
            </div>
        </div>
    );
}
