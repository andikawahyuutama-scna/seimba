import {
    CalendarClock,
    CheckCircle2,
    Clock3,
    ListTodo,
    Trash2,
    Zap,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import type { SuccessState } from './planner-constants';

type Props = {
    success: SuccessState | null;
    onClose: () => void;
};

export default function PlannerSuccessDialog({ success, onClose }: Props) {
    return (
        <Dialog
            open={success !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent
                className={`smart-task-planner__dialog smart-task-planner__success-dialog${success?.kind === 'deleted' ? ' is-deleted' : ''}`}
            >
                {success && (
                    <>
                        <span className="smart-task-planner__dialog-icon">
                            {success.kind === 'edited' ? (
                                <CalendarClock aria-hidden="true" />
                            ) : success.kind === 'deleted' ? (
                                <Trash2 aria-hidden="true" />
                            ) : (
                                <CheckCircle2 aria-hidden="true" />
                            )}
                        </span>
                        <DialogTitle>
                            {success.kind === 'added'
                                ? 'Tugas Berhasil Ditambahkan!'
                                : success.kind === 'edited'
                                  ? 'Perubahan Tugas Tersimpan!'
                                  : 'Tugas Berhasil Dihapus!'}
                        </DialogTitle>
                        <DialogDescription>
                            Tugas <strong>{success.task.title}</strong>{' '}
                            {success.kind === 'added'
                                ? 'sudah masuk ke daftar rencanamu hari ini.'
                                : success.kind === 'edited'
                                  ? 'sudah berhasil diperbarui.'
                                  : 'sudah dihapus dan jadwalmu telah dirapikan.'}
                        </DialogDescription>
                        <div className="smart-task-planner__success-summary">
                            {success.kind === 'deleted' ? (
                                <>
                                    <span>
                                        <ListTodo aria-hidden="true" />
                                        Sisa {success.remaining} Tugas
                                    </span>
                                    <i />
                                    <span>
                                        <CalendarClock aria-hidden="true" />
                                        Jadwal Diperbarui
                                    </span>
                                </>
                            ) : (
                                <>
                                    <span>
                                        <Clock3 aria-hidden="true" />
                                        {success.task.startTime} –{' '}
                                        {success.task.endTime}
                                    </span>
                                    <i />
                                    <span>
                                        <Zap aria-hidden="true" />
                                        Prioritas {success.task.priority}
                                    </span>
                                </>
                            )}
                        </div>
                        <button
                            className="smart-task-planner__success-close"
                            type="button"
                            onClick={onClose}
                        >
                            Tutup
                        </button>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
