import { Check, ListTodo } from 'lucide-react';
import type { FormEvent } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
    categories,
    isPlannerCategory,
    priorities,
    type NewTaskFields,
} from './planner-constants';

type Props = {
    editFields: NewTaskFields | null;
    onChangeFields: (fields: NewTaskFields) => void;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    busy?: boolean;
};

export default function PlannerEditDialog({
    editFields,
    onChangeFields,
    onClose,
    onSubmit,
    busy = false,
}: Props) {
    return (
        <Dialog
            open={editFields !== null}
            onOpenChange={(open) => {
                if (!open) {
                    onClose();
                }
            }}
        >
            <DialogContent className="smart-task-planner__dialog smart-task-planner__edit-dialog">
                <div className="smart-task-planner__dialog-heading">
                    <span>
                        <ListTodo aria-hidden="true" />
                    </span>
                    <div>
                        <small>SMART TASK PLANNER</small>
                        <DialogTitle>Edit Daftar Tugas</DialogTitle>
                    </div>
                </div>
                {editFields && (
                    <form
                        className="smart-task-planner__edit-form"
                        onSubmit={onSubmit}
                    >
                        <label>
                            <span>Judul tugas</span>
                            <input
                                required
                                maxLength={120}
                                value={editFields.title}
                                onChange={(event) =>
                                    onChangeFields({
                                        ...editFields,
                                        title: event.target.value,
                                    })
                                }
                            />
                        </label>
                        <label>
                            <span>Kategori</span>
                            <select
                                value={editFields.category}
                                onChange={(event) => {
                                    if (isPlannerCategory(event.target.value)) {
                                        onChangeFields({
                                            ...editFields,
                                            category: event.target.value,
                                        });
                                    }
                                }}
                            >
                                {categories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="smart-task-planner__edit-schedule">
                            <label>
                                <span>Tanggal</span>
                                <input
                                    type="date"
                                    required
                                    value={editFields.date}
                                    onChange={(event) =>
                                        onChangeFields({
                                            ...editFields,
                                            date: event.target.value,
                                        })
                                    }
                                />
                            </label>
                            <label>
                                <span>Mulai</span>
                                <input
                                    type="time"
                                    required
                                    value={editFields.startTime}
                                    onChange={(event) =>
                                        onChangeFields({
                                            ...editFields,
                                            startTime: event.target.value,
                                        })
                                    }
                                />
                            </label>
                            <label>
                                <span>Selesai</span>
                                <input
                                    type="time"
                                    required
                                    value={editFields.endTime}
                                    onChange={(event) =>
                                        onChangeFields({
                                            ...editFields,
                                            endTime: event.target.value,
                                        })
                                    }
                                />
                            </label>
                        </div>
                        <fieldset className="smart-task-planner__priority-picker">
                            <legend>Prioritas</legend>
                            <div>
                                {priorities.map((priority) => (
                                    <button
                                        className={
                                            editFields.priority === priority
                                                ? 'is-selected'
                                                : undefined
                                        }
                                        type="button"
                                        aria-pressed={
                                            editFields.priority === priority
                                        }
                                        key={priority}
                                        onClick={() =>
                                            onChangeFields({
                                                ...editFields,
                                                priority,
                                            })
                                        }
                                    >
                                        {priority}
                                    </button>
                                ))}
                            </div>
                        </fieldset>
                        <label>
                            <span>Catatan singkat</span>
                            <input
                                maxLength={180}
                                placeholder="Tambahkan catatan untuk tugas ini"
                                value={editFields.note}
                                onChange={(event) =>
                                    onChangeFields({
                                        ...editFields,
                                        note: event.target.value,
                                    })
                                }
                            />
                        </label>
                        <div className="smart-task-planner__dialog-actions">
                            <button
                                type="button"
                                className="is-secondary"
                                onClick={onClose}
                            >
                                Batal
                            </button>
                            <button type="submit" disabled={busy}>
                                <Check aria-hidden="true" />
                                {busy ? 'Menyimpan...' : 'Simpan Perubahan'}
                            </button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
