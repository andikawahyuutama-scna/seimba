import { Trash2 } from 'lucide-react';
import type { PlannerTask } from '@/components/seimba-demo-context';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

type Props = {
    task: PlannerTask | null;
    onClose: () => void;
    onConfirm: () => void;
};

export default function PlannerDeleteDialog({
    task,
    onClose,
    onConfirm,
}: Props) {
    return (
        <Dialog
            open={task !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="smart-task-planner__dialog smart-task-planner__delete-dialog">
                <span className="smart-task-planner__dialog-icon is-danger">
                    <Trash2 aria-hidden="true" />
                </span>
                <DialogTitle>Hapus Tugas Ini?</DialogTitle>
                <DialogDescription>
                    Tugas <strong>{task?.title}</strong> akan dihapus permanen
                    dari daftar rencanamu hari ini.
                </DialogDescription>
                <div className="smart-task-planner__dialog-actions">
                    <button
                        type="button"
                        className="is-secondary"
                        onClick={onClose}
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        className="is-danger"
                        onClick={onConfirm}
                    >
                        <Trash2 aria-hidden="true" />
                        Ya, Hapus
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
