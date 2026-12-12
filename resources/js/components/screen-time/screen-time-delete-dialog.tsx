import { Trash2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import type { ScreenTimeEntry } from './screen-time-types';

type Props = {
    entry: ScreenTimeEntry | null;
    busy: boolean;
    onClose: () => void;
    onConfirm: () => void;
};

export default function ScreenTimeDeleteDialog({
    entry,
    busy,
    onClose,
    onConfirm,
}: Props) {
    return (
        <Dialog
            open={entry !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="screen-time__dialog screen-time__delete-dialog">
                <span className="screen-time__dialog-icon is-danger">
                    <Trash2 aria-hidden="true" />
                </span>
                <DialogTitle>Hapus Catatan Ini?</DialogTitle>
                <DialogDescription>
                    Catatan <strong>{entry?.dateLabel}</strong> sebesar{' '}
                    <strong>{entry?.totalLabel}</strong> beserta rincian
                    aplikasinya akan dihapus permanen.
                </DialogDescription>
                <div className="screen-time__dialog-actions">
                    <button
                        type="button"
                        className="is-secondary"
                        disabled={busy}
                        onClick={onClose}
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        className="is-danger"
                        disabled={busy}
                        onClick={onConfirm}
                    >
                        <Trash2 aria-hidden="true" />
                        {busy ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
