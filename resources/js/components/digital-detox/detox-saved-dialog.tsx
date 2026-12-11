import { Check, Smartphone, Sparkles, TreePine } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

type Props = {
    open: boolean;
    dailyStepsTarget: number;
    screenTimeLimit: number;
    onOpenChange: (open: boolean) => void;
};

export default function DetoxSavedDialog({
    open,
    dailyStepsTarget,
    screenTimeLimit,
    onOpenChange,
}: Props) {
    const screenTimeLabel = `${Math.floor(screenTimeLimit / 60)}j ${String(screenTimeLimit % 60).padStart(2, '0')}m`;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="digital-detox__saved-dialog">
                <span className="digital-detox__saved-icon">
                    <Sparkles aria-hidden="true" />
                </span>
                <DialogTitle>Target Harian Tersimpan!</DialogTitle>
                <DialogDescription>
                    Target keseimbangan harianmu untuk Aktivitas & Batas Layar
                    sudah diperbarui di dashboard.
                </DialogDescription>
                <div className="digital-detox__saved-targets">
                    <span>
                        <TreePine aria-hidden="true" />
                        {dailyStepsTarget.toLocaleString('id-ID')} Langkah
                    </span>
                    <i />
                    <span>
                        <Smartphone aria-hidden="true" />
                        Maks. {screenTimeLabel}
                    </span>
                </div>
                <button
                    className="digital-detox__saved-close"
                    type="button"
                    onClick={() => onOpenChange(false)}
                >
                    <Check aria-hidden="true" />
                    Tutup
                </button>
            </DialogContent>
        </Dialog>
    );
}
