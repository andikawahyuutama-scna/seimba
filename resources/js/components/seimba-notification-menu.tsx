import { Link } from '@inertiajs/react';
import { Bell, Clock3, ListTodo, Sparkles } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSeimbaDemoTasks } from '@/components/seimba-demo-context';
import '../../css/seimba-notification-menu.css';

export default function SeimbaNotificationMenu() {
    const { tasks } = useSeimbaDemoTasks();
    const pendingTasks = tasks.filter((task) => !task.done);
    const taskSummary =
        pendingTasks.length > 1
            ? `${pendingTasks[0].title} dan ${pendingTasks.length - 1} tugas lainnya menunggu.`
            : (pendingTasks[0]?.title ?? 'Semua tugas hari ini sudah selesai.');

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    className="seimba-notification-menu__trigger"
                    type="button"
                    aria-label={`Buka riwayat notifikasi${pendingTasks.length > 0 ? `, ${pendingTasks.length} tugas belum selesai` : ''}`}
                    title="Riwayat notifikasi"
                >
                    <Bell aria-hidden="true" />
                    {pendingTasks.length > 0 && (
                        <span
                            className="seimba-notification-menu__badge"
                            aria-hidden="true"
                        />
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                className="seimba-notification-menu"
                align="end"
                sideOffset={8}
            >
                <DropdownMenuLabel className="seimba-notification-menu__title">
                    Riwayat Notifikasi
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    asChild
                    className="seimba-notification-menu__item"
                >
                    <Link href="/task-planner">
                        <span className="seimba-notification-menu__icon">
                            <ListTodo aria-hidden="true" />
                        </span>
                        <span className="seimba-notification-menu__copy">
                            <strong>
                                {pendingTasks.length > 0
                                    ? `${pendingTasks.length} tugas menunggu`
                                    : 'Tugas hari ini'}
                            </strong>
                            <span>{taskSummary}</span>
                            <small>
                                <Clock3 aria-hidden="true" />
                                Hari ini
                            </small>
                        </span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    asChild
                    className="seimba-notification-menu__item"
                >
                    <Link href="/digital-detox">
                        <span className="seimba-notification-menu__icon">
                            <Clock3 aria-hidden="true" />
                        </span>
                        <span className="seimba-notification-menu__copy">
                            <strong>Waktunya jeda layar</strong>
                            <span>
                                Ambil jeda singkat untuk menyegarkan fokusmu.
                            </span>
                            <small>
                                <Clock3 aria-hidden="true" />
                                Hari ini · 14.30
                            </small>
                        </span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                    asChild
                    className="seimba-notification-menu__item"
                >
                    <Link href="/personal-insight">
                        <span className="seimba-notification-menu__icon">
                            <Sparkles aria-hidden="true" />
                        </span>
                        <span className="seimba-notification-menu__copy">
                            <strong>Insight mingguan tersedia</strong>
                            <span>
                                Lihat rangkuman perkembangan kebiasaanmu.
                            </span>
                            <small>
                                <Clock3 aria-hidden="true" />
                                Kemarin · 20.00
                            </small>
                        </span>
                    </Link>
                </DropdownMenuItem>
                <p className="seimba-notification-menu__note">
                    Riwayat ini menggunakan data demo.
                </p>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
