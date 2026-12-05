import { actionMessage, sessionLabel } from '../courses/teaching-format';
import { GradeLimits, usedGradeKeys } from '../../../models';
import { ONE_DECIMAL_HINT, hasOneDecimal, invalidCount, isEditableStatus, isInvalidMark, limitTotal, lockedNotice, markFromInput, markHint, missingCount, parseMark, roundOne, runningTotal, stepOf } from './gradebook-format';

const WITH_PRACTICAL: GradeLimits = { attendance: 10, practical: 20, midterm: 10, oral: 10, final: 50 };
const NO_PRACTICAL: GradeLimits = { attendance: 10, practical: 0, midterm: 10, oral: 20, final: 60 };
const GRADUATION_PROJECT: GradeLimits = { attendance: 0, practical: 50, midterm: 0, oral: 50, final: 0 };

describe('F9 (A3, #4, #21): the running Total counts valid marks only; the hint names the real reason', () => {
  const marks = (overrides: Partial<Record<'attendance' | 'practical' | 'midterm' | 'oral' | 'final', number | null>>) => ({ attendance: 9, practical: 18, midterm: 8, oral: null, final: null, ...overrides });

  it('valid marks: the sum of the entered marks (35, and 42.5 with an Oral of 7.5)', () => {
    expect(runningTotal(marks({}), WITH_PRACTICAL)).toBe(35);
    expect(runningTotal(marks({ oral: 7.5 }), WITH_PRACTICAL)).toBe(42.5);
    expect(runningTotal(marks({ oral: 10 }), WITH_PRACTICAL)).toBe(45);
    expect(runningTotal(marks({ oral: 0 }), WITH_PRACTICAL)).toBe(35);
  });

  it.each([
    ['7.55 (two decimals)', 7.55],
    ['11 (above the limit 10)', 11],
    ['-1 (below 0)', -1],
  ])('%s is not counted in the Total', (_label, oral) => {
    expect(runningTotal(marks({ oral }), WITH_PRACTICAL)).toBe(35);
  });

  it('a row with no marks has no Total (null, shown as "—"), not 0; a row with only invalid marks has none either', () => {
    expect(runningTotal({ attendance: null, practical: null, midterm: null, oral: null, final: null }, WITH_PRACTICAL)).toBeNull();
    expect(runningTotal({ attendance: 11, practical: null, midterm: null, oral: 7.55, final: null }, WITH_PRACTICAL)).toBeNull();
  });

  it('a component the course does not use is never counted', () => {
    expect(runningTotal({ attendance: 9, practical: 5, midterm: null, oral: null, final: null }, NO_PRACTICAL)).toBe(9);
  });

  it('markHint: 7.55 gets the one-decimal sentence; 11 and -1 keep the range; a valid or empty box has none', () => {
    expect(markHint('oral', 7.55, WITH_PRACTICAL)).toBe(ONE_DECIMAL_HINT);
    expect(ONE_DECIMAL_HINT).toBe('The mark can have one decimal place only.');
    expect(markHint('oral', 11, WITH_PRACTICAL)).toBe('0–10');
    expect(markHint('oral', -1, WITH_PRACTICAL)).toBe('0–10');
    expect(markHint('oral', 11.55, WITH_PRACTICAL)).toBe('0–10');
    expect(markHint('oral', 7.5, WITH_PRACTICAL)).toBe('');
    expect(markHint('oral', null, WITH_PRACTICAL)).toBe('');
  });
});

describe('gradebook and session helpers (F3.4)', () => {
  it('sessionLabel: the prototype en-GB label, without time-zone shift', () => {
    expect(sessionLabel('2026-09-26')).toBe('Sat 26 Sep');
    expect(sessionLabel('2026-12-02')).toBe('Wed 02 Dec');
  });

  it('actionMessage: the API message of a 4xx, else the fallback', () => {
    expect(actionMessage({ status: 409, code: 'gradebook_locked', message: 'Locked.' }, 'x')).toBe('Locked.');
    expect(actionMessage({ status: 500, code: 'server', message: 'Boom' }, 'Fallback')).toBe('Fallback');
    expect(actionMessage(new Error('no'), 'Fallback')).toBe('Fallback');
  });

  it('isInvalidMark: outside 0 to the limit or more than one decimal place (7.5 is valid, 7.25 is not)', () => {
    const l = WITH_PRACTICAL;
    expect([isInvalidMark('attendance', 10, l), isInvalidMark('attendance', 11, l), isInvalidMark('final', -1, l), isInvalidMark('final', 7.5, l), isInvalidMark('final', 7.25, l), isInvalidMark('final', null, l)]).toEqual([false, true, true, false, true, false]);
    expect([isInvalidMark('final', 50, l), isInvalidMark('final', 51, l), isInvalidMark('final', 60, NO_PRACTICAL), isInvalidMark('midterm', 11, l)]).toEqual([false, true, false, true]);
    expect([hasOneDecimal(7), hasOneDecimal(7.5), hasOneDecimal(0.3), hasOneDecimal(29.9), hasOneDecimal(7.05), hasOneDecimal(Number.NaN)]).toEqual([true, true, true, true, false, false]);
  });

  it('rounding: the Total is rounded to one decimal place (no floating point noise)', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(roundOne(0.1 + 0.2)).toBe(0.3);
    expect(roundOne(27.500000000000004)).toBe(27.5);
    const l: GradeLimits = { attendance: 10, practical: 20, midterm: 30, oral: 10, final: 30 };
    expect(runningTotal({ attendance: 8.1, practical: 15.2, midterm: 0.1, oral: 0.2, final: 3.7 }, l)).toBe(27.3);
    expect(String(runningTotal({ attendance: 9, practical: 18, midterm: 25, oral: 8, final: 27 }, l))).toBe('87');
    expect(String(runningTotal({ attendance: 9, practical: 18, midterm: 25, oral: 8, final: 27.5 }, l))).toBe('87.5');
  });

  it('markFromInput: "7." while typing (empty value with badInput) keeps the previous mark; a real empty box is null', () => {
    expect(markFromInput('', true, 7)).toBe(7);
    expect(markFromInput('', true, null)).toBeNull();
    expect(markFromInput('', false, 7)).toBeNull();
    expect(markFromInput('7.5', false, 7)).toBe(7.5);
    expect(markFromInput('7.', false, null)).toBe(7);
  });

  it('Returned is editable and shows as the Draft step; the other statuses lock the book', () => {
    const all = ['Draft', 'Returned', 'Submitted', 'Approved', 'Published'] as const;
    expect(all.map((status) => isEditableStatus(status))).toEqual([true, true, false, false, false]);
    expect(all.map((status) => stepOf(status))).toEqual([0, 0, 1, 2, 3]);
  });

  it('F7: counts and running total follow the API limits (used components only; a deprived Final is never missing)', () => {
    const full = { attendance: 9, practical: 18, midterm: 8, oral: 8, final: 45 };
    const partial = { ...full, final: null };
    expect([missingCount(partial, WITH_PRACTICAL), invalidCount({ ...full, oral: 12 }, WITH_PRACTICAL), runningTotal(partial, WITH_PRACTICAL)]).toEqual([1, 1, 43]);
    expect(missingCount(partial, WITH_PRACTICAL, true)).toBe(0);
    const noPractical = { attendance: 9, practical: null, midterm: 8, oral: 18, final: null };
    expect([missingCount(noPractical, NO_PRACTICAL), invalidCount({ ...noPractical, oral: 20 }, NO_PRACTICAL)]).toEqual([1, 0]);
    const project = { attendance: null, practical: 40, midterm: null, oral: null, final: null };
    expect(missingCount(project, GRADUATION_PROJECT)).toBe(1);
    expect(usedGradeKeys(GRADUATION_PROJECT)).toEqual(['practical', 'oral']);
    expect(usedGradeKeys(NO_PRACTICAL)).toEqual(['attendance', 'midterm', 'oral', 'final']);
    expect([limitTotal(WITH_PRACTICAL), limitTotal(NO_PRACTICAL), limitTotal(GRADUATION_PROJECT)]).toEqual([100, 100, 100]);
  });

  it('parseMark and the locked notices', () => {
    expect([parseMark(''), parseMark(' 7 '), parseMark('35')]).toEqual([null, 7, 35]);
    expect(lockedNotice('Published')).toBe('Published. Each student sees these results once all of his or her courses in this term are published.');
  });
});
