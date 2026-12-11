import { Link } from '@inertiajs/react';
import { BookOpen, Sprout } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import type { MoodName } from '@/components/seimba-demo-context';
import { moodTopicLabels } from './mood-energy-constants';

type Props = {
    savedReflectionId: number | null;
    mood: MoodName;
    onClose: () => void;
    onSelectReflection: (id: number) => void;
};

export default function MoodEnergySavedDialog({
    savedReflectionId,
    mood,
    onClose,
    onSelectReflection,
}: Props) {
    return (
        <Dialog
            open={savedReflectionId !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="mood-energy__success-dialog">
                <span className="mood-energy__success-icon">
                    <BookOpen aria-hidden="true" />
                </span>
                <DialogTitle>Refleksi Berhasil Disimpan!</DialogTitle>
                <DialogDescription>
                    Catatan refleksi harianmu tentang {moodTopicLabels[mood]}{' '}
                    telah tersimpan di jurnalmu.
                </DialogDescription>
                <div className="mood-energy__success-reward">
                    <span>
                        <Sprout aria-hidden="true" />
                        +10 Garden Poin
                    </span>
                    <i />
                    <span>
                        <BookOpen aria-hidden="true" />
                        Jurnal Harian
                    </span>
                </div>
                <Link
                    href="/mood-energy/history"
                    className="mood-energy__success-link"
                    onClick={() => {
                        if (savedReflectionId !== null) {
                            onSelectReflection(savedReflectionId);
                        }
                        onClose();
                    }}
                >
                    Lihat Detail Refleksi
                </Link>
            </DialogContent>
        </Dialog>
    );
}
