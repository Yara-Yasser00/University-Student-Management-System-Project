import { CurrentTerm, DashboardClass, DashboardNextClass, WeekDay } from '../../models';
import { MONTHS, shortTime } from '../../shared/format/portal-format';

export {
  EMPTY_VALUE,
  GENERAL_DIVISION,
  collegeImages,
  departmentLabel,
  dateLine,
  display,
  examDate,
  examDateBox,
  greeting,
  isoDateParts,
  longDate,
  shortTime,
  weekdayName,
} from '../../shared/format/portal-format';

const DAY_NAMES: Record<WeekDay, string> = {
  Sat: 'Saturday', Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
};

export function firstName(nameEn: string): string {
  return nameEn.trim().split(/\s+/)[0] ?? '';
}

export function shortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number);
  return `${day} ${MONTHS[month - 1].slice(0, 3)}`;
}

export function dayName(day: WeekDay): string {
  return DAY_NAMES[day];
}

export function gpaNote(change: number | null): string {
  if (change === null) return 'First term on record';
  if (change > 0) return `Up ${change.toFixed(2)} from last term`;
  if (change < 0) return `Down ${Math.abs(change).toFixed(2)} from last term`;
  return 'No change from last term';
}

export function attendanceNote(registeredCourses: number): string {
  return `Across ${registeredCourses} registered ${registeredCourses === 1 ? 'course' : 'courses'}`;
}

export function creditsRemaining(earned: number, graduation: number): number {
  return Math.max(0, graduation - earned);
}

export function degreePercent(earned: number, graduation: number): number {
  if (graduation <= 0) return 0;
  return Math.min(100, Math.round((earned / graduation) * 100));
}

export function barWidth(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.max(0, Math.min(100, (part / whole) * 100));
}

export function activityTime(occurredAt: string, now: Date): string {
  const date = new Date(occurredAt);
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  if (sameDay) return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

export interface HeroClass {
  label: 'Now in class' | 'Next class';
  live: boolean;
  courseName: string;
  courseCode: string;
  detail: string;
}

export function heroClass(today: readonly DashboardClass[], nextClass: DashboardNextClass | null): HeroClass | null {
  const now = today.find((item) => item.isNow);
  const item = now ?? today[0] ?? nextClass;
  if (!item) return null;
  return {
    label: now ? 'Now in class' : 'Next class',
    live: !!now,
    courseName: item.courseName,
    courseCode: item.courseCode,
    detail: `${item.activityType} · ${shortTime(item.startTime)}–${shortTime(item.endTime)} · Room ${item.roomCode}`,
  };
}

export function classDetail(item: DashboardClass | DashboardNextClass): string {
  return `${item.courseCode} · ${item.activityType} · ${item.instructorName} · Room ${item.roomCode}`;
}

export function documentYearLine(term: CurrentTerm): string {
  return `Academic Year ${term.academicYear} · ${term.termName} Term`;
}

export function printDateTime(now: Date): string {
  return `Print date and time: ${now.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`;
}
