import { GradeScaleRow } from '../../../models';
import { mockAttendanceRules } from './mock-attendance-rules';

export const MOCK_GRADE_KEYS = ['attendance', 'practical', 'midterm', 'oral', 'final'] as const;
export type MockGradeKey = (typeof MOCK_GRADE_KEYS)[number];
export type MockMarks = Record<MockGradeKey, number | null>;
export { mockAttendanceRules } from './mock-attendance-rules';

export const MOCK_GRADE_SCALE: readonly GradeScaleRow[] = [
  { letter: 'A', minTotal: 90, gradePoints: 4.0 },
  { letter: 'A−', minTotal: 85, gradePoints: 3.67 },
  { letter: 'B+', minTotal: 80, gradePoints: 3.33 },
  { letter: 'B', minTotal: 75, gradePoints: 3.0 },
  { letter: 'B−', minTotal: 70, gradePoints: 2.67 },
  { letter: 'C+', minTotal: 65, gradePoints: 2.33 },
  { letter: 'C', minTotal: 60, gradePoints: 2.0 },
  { letter: 'C−', minTotal: 56, gradePoints: 1.67 },
  { letter: 'D+', minTotal: 53, gradePoints: 1.33 },
  { letter: 'D', minTotal: 50, gradePoints: 1.0 },
  { letter: 'F', minTotal: 0, gradePoints: 0.0 },
];

export const PASS_MARK = 50;

export type MockLimits = Record<MockGradeKey, number>;

export const GRADUATION_PROJECT_CODES: readonly string[] = ['CS 481', 'IS 451', 'IT 461', 'AI 434'];

export const LIMITS_WITH_PRACTICAL: MockLimits = { attendance: 10, practical: 20, midterm: 10, oral: 10, final: 50 };
export const LIMITS_NO_PRACTICAL: MockLimits = { attendance: 10, practical: 0, midterm: 10, oral: 20, final: 60 };
export const LIMITS_GRADUATION_PROJECT: MockLimits = { attendance: 0, practical: 50, midterm: 0, oral: 50, final: 0 };

export function limitsOf(code: string, hasPractical: boolean): MockLimits {
  if (GRADUATION_PROJECT_CODES.includes(code)) return { ...LIMITS_GRADUATION_PROJECT };
  return { ...(hasPractical ? LIMITS_WITH_PRACTICAL : LIMITS_NO_PRACTICAL) };
}

export const usedKeys = (limits: MockLimits): MockGradeKey[] => MOCK_GRADE_KEYS.filter((key) => limits[key] > 0);

const round1 = (value: number) => Math.round(value * 10) / 10;

export function scaleRowOf(total: number): GradeScaleRow {
  return MOCK_GRADE_SCALE.find((row) => total >= row.minTotal) ?? MOCK_GRADE_SCALE[MOCK_GRADE_SCALE.length - 1];
}

export interface MockRowResult {
  marks: MockMarks;
  total: number | null;
  letter: string | null;
  passed: boolean | null;
}

export function rowResult(stored: MockMarks, limits: MockLimits, deprived: boolean): MockRowResult {
  const marks = { ...stored };
  for (const key of MOCK_GRADE_KEYS) if (limits[key] === 0) marks[key] = null;
  if (deprived && limits.final > 0) marks.final = 0;
  const used = usedKeys(limits);
  const complete = used.every((key) => marks[key] !== null);
  const total = complete ? round1(used.reduce((sum, key) => sum + (marks[key] ?? 0), 0)) : null;
  if (deprived) return { marks, total, letter: 'F', passed: false };
  return { marks, total, letter: total === null ? null : scaleRowOf(total).letter, passed: total === null ? null : total >= PASS_MARK };
}

export function missingOf(stored: MockMarks, limits: MockLimits, deprived: boolean, skipFinal = false): number {
  return usedKeys(limits).filter((key) => stored[key] === null && !(key === 'final' && (deprived || skipFinal))).length;
}

export const MARKS_INVALID_MESSAGE = 'Please correct the highlighted fields.';

export const markRangeMessage = (limit: number) => `The mark must be between 0 and ${limit}.`;
export const unusedComponentMessage = (component: string) => `This course has no ${component.toLowerCase()} mark.`;
export const DEPRIVED_FINAL_MESSAGE = 'The student is deprived of the final exam.';
export const ONE_DECIMAL_MESSAGE = 'The mark can have one decimal place only.';
export const INVALID_VALUE_MESSAGE = 'The value is not valid.';

const oneDecimal = (value: number) => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9;

export function markError(key: MockGradeKey, value: unknown, limits: MockLimits, deprived: boolean): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return INVALID_VALUE_MESSAGE;
  if (limits[key] === 0) return unusedComponentMessage(key);
  if (value < 0 || value > limits[key]) return markRangeMessage(limits[key]);
  if (!oneDecimal(value)) return ONE_DECIMAL_MESSAGE;
  if (deprived && key === 'final' && value !== 0) return DEPRIVED_FINAL_MESSAGE;
  return null;
}

export const GOOD_FROM = 85;

export function attendanceLevelOf(percent: number): 'Good' | 'Warning' | 'AtRisk' {
  if (percent >= GOOD_FROM) return 'Good';
  if (percent >= mockAttendanceRules().warningPercent) return 'Warning';
  return 'AtRisk';
}

export function isDeprived(absent: number, termSessions: number): boolean {
  if (termSessions <= 0) return false;
  return absent > (termSessions * (100 - mockAttendanceRules().deprivationPercent)) / 100;
}
