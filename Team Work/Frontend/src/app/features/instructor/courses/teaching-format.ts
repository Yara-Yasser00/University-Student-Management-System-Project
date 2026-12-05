import { AcademicLevel, GroupType, InstructorScheduleLecture, WeekDay } from '../../../models';
import { isApiError } from '../../../core/api/api-error';
import { EMPTY_VALUE, MONTHS, isoDateParts, shortTime } from '../../../shared/format/portal-format';
import { dayName } from '../../student/student-format';

export const WEEK_DAYS: readonly WeekDay[] = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];

export function formatSlot(slot: { day: WeekDay; startTime: string; endTime: string }): string {
  return `${slot.day} ${shortTime(slot.startTime)}–${shortTime(slot.endTime)}`;
}

const SESSION_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function sessionLabel(isoDate: string): string {
  const { month, day, weekday } = isoDateParts(isoDate);
  return `${SESSION_WEEKDAYS[weekday]} ${String(day).padStart(2, '0')} ${MONTHS[month - 1].slice(0, 3)}`;
}

export function actionMessage(error: unknown, fallback: string): string {
  return isApiError(error) && error.status >= 400 && error.status < 500 && error.message ? error.message : fallback;
}

export function groupCountText(count: number): string {
  return `${count} ${count === 1 ? 'group' : 'groups'}`;
}

export function allGroupsText(groupType: GroupType): string {
  return `All ${groupType.toLowerCase()} groups`;
}

export function levelChipClass(level: AcademicLevel): string {
  return `level-chip level-${level.toLowerCase()}`;
}

export function studentGroup(groupType: GroupType | null, groupNumber: number | null): string {
  return groupType === null || groupNumber === null ? EMPTY_VALUE : `${groupType} ${groupNumber}`;
}

export function filterRoster<T extends { nameEn: string; loginID: string; groupNumber: number | null }>(rows: readonly T[], group: string, query: string): T[] {
  const text = query.trim().toLowerCase();
  return rows.filter((row) => (group === 'all' || String(row.groupNumber) === group) && (!text || `${row.nameEn} ${row.loginID}`.toLowerCase().includes(text)));
}

export function sortLectures(lectures: readonly InstructorScheduleLecture[]): InstructorScheduleLecture[] {
  return [...lectures].sort((a, b) => WEEK_DAYS.indexOf(a.day) - WEEK_DAYS.indexOf(b.day) || a.startTime.localeCompare(b.startTime));
}

export interface LectureRow {
  lecture: InstructorScheduleLecture;
  day: string;
  time: string;
  daySpan: number;
}

export function lectureRows(sorted: readonly InstructorScheduleLecture[]): LectureRow[] {
  return sorted.map((lecture, index) => {
    const first = index === 0 || sorted[index - 1].day !== lecture.day;
    return {
      lecture,
      day: dayName(lecture.day),
      time: `${shortTime(lecture.startTime)}–${shortTime(lecture.endTime)}`,
      daySpan: first ? sorted.filter((item) => item.day === lecture.day).length : 0,
    };
  });
}
