import { GradeScaleRow, ResultTerm } from '../../../models';
import { EMPTY_VALUE, fixedText, hasNumber } from '../../../shared/format/portal-format';

export interface GradingRow {
  letter: string;
  points: string;
  range: string;
}

export const PASS_FAIL_ROW: GradingRow = { letter: 'P / F', points: 'Not calculated', range: 'Pass / Fail' };

export function gradingRows(scale: readonly GradeScaleRow[]): GradingRow[] {
  const sorted = [...scale].sort((a, b) => b.minTotal - a.minTotal);
  const rows = sorted.map((row, index) => ({
    letter: row.letter,
    points: fixedText(row.gradePoints),
    range: `${row.minTotal}–${index === 0 ? 100 : sorted[index - 1].minTotal - 1}`,
  }));
  return [...rows, PASS_FAIL_ROW];
}

export function termTitle(term: Pick<ResultTerm, 'termName' | 'academicYear'>): string {
  return `${term.termName} Term ${term.academicYear}`;
}

export function gpaText(value: number | null): string {
  return fixedText(value, 2);
}

export function hoursText(value: number | null): string {
  return hasNumber(value) ? String(value) : EMPTY_VALUE;
}
