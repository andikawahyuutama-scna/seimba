import { describe, expect, it } from 'vitest';
import { getNewTaskFields } from './planner-constants';

describe('getNewTaskFields', () => {
    it('keeps the start time on the deadline date for early-morning deadlines', () => {
        const fields = getNewTaskFields(
            'Tugas subuh',
            'Study',
            'Sedang',
            '2026-12-17T00:30',
        );

        expect(fields.date).toBe('2026-12-17');
        expect(fields.startTime).toBe('00:00');
        expect(fields.endTime).toBe('00:30');
        expect(
            `${fields.date}T${fields.startTime}` <=
                `${fields.date}T${fields.endTime}`,
        ).toBe(true);
    });

    it('clamps midnight deadlines to the same day instead of the previous day', () => {
        const fields = getNewTaskFields(
            'Tugas tengah malam',
            'Work',
            'Tinggi',
            '2026-12-17T00:00',
        );

        expect(fields.date).toBe('2026-12-17');
        expect(fields.startTime).toBe('00:00');
        expect(fields.endTime).toBe('00:00');
    });

    it('uses a one-hour window for regular deadlines', () => {
        const fields = getNewTaskFields(
            'Tugas sore',
            'Personal',
            'Rendah',
            '2026-12-17T16:00',
        );

        expect(fields.date).toBe('2026-12-17');
        expect(fields.startTime).toBe('15:00');
        expect(fields.endTime).toBe('16:00');
    });
});
