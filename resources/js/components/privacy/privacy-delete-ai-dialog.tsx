import { Loader2, Trash2 } from 'lucide-react';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

type PrivacyDeleteAiDialogProps = {
    disabled: boolean;
    deleting: boolean;
    onConfirm: () => void;
};

export default function PrivacyDeleteAiDialog({
    disabled,
    deleting,
    onConfirm,
}: PrivacyDeleteAiDialogProps) {
    return (
        <Dialog>
            <DialogTrigger asChild>
                <button
                    className="privacy-data-item__action is-danger"
                    type="button"
                    disabled={disabled || deleting}
                >
                    {deleting ? (
                        <Loader2
                            aria-hidden="true"
                            className="privacy-spin"
                        />
                    ) : (
                        'Hapus'
                    )}
                </button>
            </DialogTrigger>
            <DialogContent className="seimba-delete-dialog">
                <span className="seimba-delete-dialog__icon">
                    <Trash2 aria-hidden="true" />
                </span>
                <DialogTitle>Hapus semua percakapan AI?</DialogTitle>
                <DialogDescription>
                    Seluruh riwayat percakapan dan pesan AI milikmu akan dihapus
                    permanen. Tindakan ini tidak dapat dibatalkan.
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
                            onClick={onConfirm}
                        >
                            <Trash2 aria-hidden="true" />
                            Hapus permanen
                        </button>
                    </DialogClose>
                </div>
            </DialogContent>
        </Dialog>
    );
}