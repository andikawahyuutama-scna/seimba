import { Trash2 } from 'lucide-react';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import type { NotificationItem } from '@/types';

type NotificationDeleteDialogProps = {
    notification: NotificationItem;
    disabled: boolean;
    onConfirm: (notification: NotificationItem) => void;
};

export default function NotificationDeleteDialog({
    notification,
    disabled,
    onConfirm,
}: NotificationDeleteDialogProps) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className="notifications-page__delete"
                    disabled={disabled}
                >
                    <Trash2 aria-hidden="true" />
                    Hapus
                </button>
            </DialogTrigger>
            <DialogContent className="seimba-delete-dialog">
                <span className="seimba-delete-dialog__icon">
                    <Trash2 aria-hidden="true" />
                </span>
                <DialogTitle>Hapus notifikasi ini?</DialogTitle>
                <DialogDescription>
                    Notifikasi “{notification.title}” akan dihapus
                    permanen. Kamu tetap bisa menerima pengingat baru di masa
                    depan.
                </DialogDescription>
                <div className="seimba-delete-dialog__actions">
                    <DialogClose asChild>
                        <button
                            type="button"
                            className="seimba-delete-dialog__cancel"
                        >
                            Batal
                        </button>
                    </DialogClose>
                    <DialogClose asChild>
                        <button
                            type="button"
                            className="seimba-delete-dialog__confirm"
                            onClick={() => onConfirm(notification)}
                        >
                            <Trash2 aria-hidden="true" />
                            Hapus
                        </button>
                    </DialogClose>
                </div>
            </DialogContent>
        </Dialog>
    );
}