import { GradeKey, GradeLimits, GradeMarks, GradebookStatus, usedGradeKeys } from '../../../models';

export const GRADE_LABELS: Record<GradeKey, string> = { attendance: 'Attendance', practical: 'Practical', midterm: 'Midterm', oral: 'Oral', final: 'Final' };

export const GRADE_STEPS: readonly GradebookStatus[] = [GradebookStatus.Draft, GradebookStatus.Submitted, GradebookStatus.Approved, GradebookStatus.Published];

export function isEditableStatus(status: GradebookStatus): boolean {
  return status === GradebookStatus.Draft || status === GradebookStatus.Returned;
}

export function stepOf(status: GradebookStatus): number {
  return status === GradebookStatus.Returned ? 0 : GRADE_STEPS.indexOf(status);
}

export function roundOne(value: number): number {
  return Math.round(value * 10) / 10;
}

export function hasOneDecimal(value: number): boolean {
  return Number.isFinite(value) && Math.abs(value * 10 - Math.round(value * 10)) < 1e-9;
}

export function isInvalidMark(key: GradeKey, value: number | null, limits: GradeLimits): boolean {
  return value !== null && (!hasOneDecimal(value) || value < 0 || value > limits[key]);
}

export function missingCount(marks: GradeMarks, limits: GradeLimits, deprived = false): number {
  return usedGradeKeys(limits).filter((key) => marks[key] === null && !(deprived && key === 'final')).length;
}

export function invalidCount(marks: GradeMarks, limits: GradeLimits): number {
  return usedGradeKeys(limits).filter((key) => isInvalidMark(key, marks[key], limits)).length;
}

export function runningTotal(marks: GradeMarks, limits: GradeLimits): number | null {
  const valid = usedGradeKeys(limits)
    .map((key) => ({ key, value: marks[key] }))
    .filter((item): item is { key: GradeKey; value: number } => item.value !== null && !isInvalidMark(item.key, item.value, limits));
  if (!valid.length) return null;
  return roundOne(valid.reduce((sum, item) => sum + item.value, 0));
}

export const ONE_DECIMAL_HINT = 'The mark can have one decimal place only.';

export function markHint(key: GradeKey, value: number | null, limits: GradeLimits): string {
  if (value === null || !isInvalidMark(key, value, limits)) return '';
  if (value < 0 || value > limits[key]) return `0–${limits[key]}`;
  return ONE_DECIMAL_HINT;
}

export function limitTotal(limits: GradeLimits): number {
  return roundOne(Object.values(limits).reduce((sum, value) => sum + value, 0));
}

export function parseMark(value: string): number | null {
  const text = value.trim();
  if (text === '') return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function markFromInput(value: string, badInput: boolean, previous: number | null): number | null {
  if (badInput && value.trim() === '') return previous;
  return parseMark(value);
}

export const PUBLISHED_RESULTS_NOTE = 'Published. Each student sees these results once all of his or her courses in this term are published.';

export function lockedNotice(status: GradebookStatus): string {
  if (status === GradebookStatus.Submitted) return 'Submitted to the College Admin. Grades are locked while they are reviewed.';
  if (status === GradebookStatus.Approved) return 'Approved by the College Admin. Results will be visible to students after publishing.';
  return PUBLISHED_RESULTS_NOTE;
}
