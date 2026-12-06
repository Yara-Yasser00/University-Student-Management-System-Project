import { isApiError } from '../../core/api/api-error';
import { AcademicLevel, ActivityType, AttentionType, CollegeCourseRow, CollegeRegistrationCard, CollegeRegistrationPeriod, CourseRef, ExamConflict, ExamType, PublicationStatus, sameLevelCoursesClash, WeekDay } from '../../models';
import { EMPTY_VALUE, countText, fixedText, shortTime } from '../../shared/format/portal-format';

const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;

export function registrationSentence(card: CollegeRegistrationCard): string {
  if (card.manualOverride === 'ForcedClosed') return 'Closed manually by the college admin';
  if (card.manualOverride === 'ForcedOpen') return 'Reopened manually by the college admin';
  if (card.status === 'Scheduled') return card.daysUntilChange === null ? 'Scheduled' : `Opens in ${days(card.daysUntilChange)}`;
  if (card.status === 'Open') return card.daysUntilChange === null ? 'Open' : `Closes in ${days(card.daysUntilChange)}`;
  return 'The registration window has ended';
}

export const ATTENTION_ROUTE: Record<AttentionType, string> = {
  ResultsAwaitingApproval: '/admin/college/results',
  ExamConflicts: '/admin/college/exams',
  RegistrationStatus: '/admin/college/registration-period',
  SchedulesUnpublished: '/admin/college/lecture-schedule',
};

export function gpaText(gpa: number | null): string {
  return fixedText(gpa, 2);
}

export function lectureSlot(day: WeekDay, start: string, end: string): string {
  return `${day} ${shortTime(start)}–${shortTime(end)}`;
}

export { countText } from '../../shared/format/portal-format';

export function writeError(error: unknown, fallback: string): string {
  return isApiError(error) && error.status >= 400 && error.status < 500 && error.message ? error.message : fallback;
}

export function splitFieldErrors(fieldErrors: Readonly<Record<string, string>>, placed: readonly string[]): { fields: Record<string, string>; notice: string } {
  const fields: Record<string, string> = {};
  const others: string[] = [];
  for (const [key, message] of Object.entries(fieldErrors)) {
    if (placed.includes(key)) fields[key] = message;
    else if (message && !others.includes(message)) others.push(message);
  }
  return { fields, notice: others.join(' ') };
}

export const NAME_TITLE_MESSAGE = 'Enter the name without a title.';

export function startsWithTitle(nameEn: string): boolean {
  return /^(dr|prof|eng|mr|mrs|ms)(\.|\s|$)/i.test(nameEn.trim());
}

export function loadError(error: unknown, fallback: string): string {
  return isApiError(error) && error.status === 403 && error.message ? error.message : fallback;
}

export function scheduleWriteError(error: unknown, fallback: string): string {
  const field = isApiError(error) && error.status === 400 ? Object.values(error.fieldErrors ?? {}).find(Boolean) : undefined;
  return field || writeError(error, fallback);
}

export const isNotFound = (error: unknown) => isApiError(error) && error.status === 404;

export function courseTypeText(type: ActivityType): string {
  return type === 'None' ? 'Lecture only' : `Lecture + ${type}`;
}

export function departmentCourseTypeText(type: ActivityType): string {
  return type === 'None' ? 'Lecture' : `Lecture + ${type}`;
}

export function courseRefText(ref: CourseRef | null): string {
  return ref ? `${ref.code} · ${ref.name}` : EMPTY_VALUE;
}

export function sharedNote(row: Pick<CollegeCourseRow, 'isShared' | 'departments'>): string | null {
  return row.isShared ? `Shared · ${row.departments.map((dept) => dept.code).join(' · ')}` : null;
}

export function offeredToText(departments: readonly string[]): string {
  return departments.length ? departments.join(' · ') : 'All departments (general course)';
}

export function departmentsHint(codes: readonly string[]): string {
  if (!codes.length) return 'No department selected: this is a general course for all departments.';
  return `Offered to: ${codes.join(' · ')}${codes.length > 1 ? ' (shared course)' : ''}`;
}

export function meetingText(group: { groupType: string; groupNumber: number } | null): string {
  return group ? `${group.groupType} ${group.groupNumber}` : 'Lecture';
}

export const SCHEDULE_DAYS: readonly WeekDay[] = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
export const SCHEDULE_START_TIMES: readonly string[] = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
const LECTURE_SLOT_DAYS: readonly WeekDay[] = ['Thu', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'];

export function plusHours(start: string, hours: number): string {
  return `${String(Number(start.slice(0, 2)) + hours).padStart(2, '0')}${start.slice(2, 5)}`;
}

export function lectureStartTimes(creditHours: number): string[] {
  return SCHEDULE_START_TIMES.filter((time) => plusHours(time, creditHours) <= '18:00');
}

export function scheduleStatusText(status: PublicationStatus): string {
  return status === 'UnpublishedChanges' ? 'Unpublished changes' : status;
}

export function scheduleStatusClass(status: PublicationStatus): string {
  return `st-${scheduleStatusText(status).split(' ')[0].toLowerCase()}`;
}

export function groupCountText(activityType: ActivityType, count: number): string {
  const word = activityType === 'Lab' ? 'lab' : activityType === 'Section' ? 'section' : 'group';
  return countText(count, word);
}

interface SlotBooking {
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  staffID: number;
  level: AcademicLevel;
  kind: string;
  departmentIDs: readonly number[];
}

const levelBlocks = (booking: SlotBooking, level: AcademicLevel, departmentIDs: readonly number[]) =>
  booking.level === level && sameLevelCoursesClash(booking.departmentIDs, departmentIDs);

const overlapsSlot = (booking: SlotBooking, day: WeekDay, start: string, end: string) =>
  booking.day === day && start < shortTime(booking.endTime) && shortTime(booking.startTime) < end;

export function eligibleInstructors<T extends { departmentID: number | null }>(instructors: readonly T[], departmentIDs: readonly number[] | undefined): T[] {
  return !departmentIDs || departmentIDs.length === 0 ? [...instructors] : instructors.filter((item) => item.departmentID !== null && departmentIDs.includes(item.departmentID));
}

export function firstFreeLectureSlot(bookings: readonly SlotBooking[], level: AcademicLevel, departmentIDs: readonly number[], staffID: number, roomCode: string, creditHours: number): { day: WeekDay; start: string } {
  for (const day of LECTURE_SLOT_DAYS) {
    for (const start of lectureStartTimes(creditHours)) {
      const end = plusHours(start, creditHours);
      const taken = bookings.some((booking) => overlapsSlot(booking, day, start, end) && (booking.roomCode === roomCode || booking.staffID === staffID || levelBlocks(booking, level, departmentIDs)));
      if (!taken) return { day, start };
    }
  }
  return { day: 'Thu', start: '08:00' };
}

export function firstFreeGroupSlot(bookings: readonly SlotBooking[], level: AcademicLevel, departmentIDs: readonly number[], staffID: number, roomCode: string): { day: WeekDay; start: string } {
  for (const start of SCHEDULE_START_TIMES) {
    const end = plusHours(start, 2);
    for (const day of SCHEDULE_DAYS) {
      const taken = bookings.some((booking) => overlapsSlot(booking, day, start, end) && (booking.roomCode === roomCode || booking.staffID === staffID || (booking.kind === 'Lecture' && levelBlocks(booking, level, departmentIDs))));
      if (!taken) return { day, start };
    }
  }
  return { day: 'Thu', start: '08:00' };
}

export function periodSentence(period: Pick<CollegeRegistrationPeriod, 'status' | 'manualOverride' | 'daysUntilChange' | 'opensAt' | 'closesAt'>): string {
  if (period.manualOverride === 'ForcedClosed') return 'Closed manually by the college admin';
  if (period.manualOverride === 'ForcedOpen') return 'Reopened manually by the college admin';
  const n = period.daysUntilChange;
  if (period.status === 'Scheduled') return n === 0 ? 'Opens today' : n === null ? 'Scheduled' : `Opens in ${countText(n, 'day')}`;
  if (period.status === 'Open') return n === 0 ? 'Closes today' : n === null ? 'Open' : `Closes in ${countText(n, 'day')}`;
  if (period.opensAt === null && period.closesAt === null) return 'No registration dates are saved yet.';
  return 'The registration window has ended';
}

export function progressRow(row: { registered: number; total: number }): { pct: number; notRegistered: number } {
  return { pct: row.total > 0 ? Math.round((row.registered / row.total) * 100) : 0, notRegistered: row.total - row.registered };
}

export function gpaRangeText(rule: { minGpa: number; maxGpa: number }): string {
  return `GPA ${fixedText(rule.minGpa)} – ${fixedText(rule.maxGpa)}`;
}

export const EXAM_TYPES: readonly ExamType[] = ['Midterm', 'Final'];
export const EXAM_DURATIONS: readonly number[] = [1, 2, 3];

export function durationText(hours: number): string {
  return countText(hours, 'hour');
}

export function examDuration(start: string, end: string): number {
  return Number(end.slice(0, 2)) - Number(start.slice(0, 2));
}

export function conflictBannerText(count: number): string {
  return `${count} conflict${count === 1 ? '' : 's'} must be fixed before publishing:`;
}

export function examConflictsRefusal(error: unknown, fallback: string): string {
  const text = writeError(error, fallback);
  if (!isApiError(error) || error.code !== 'conflicts_exist' || !Array.isArray(error.conflicts)) return text;
  const lines = (error.conflicts as unknown as { message?: unknown }[])
    .map((item) => (typeof item?.message === 'string' ? item.message.trim() : ''))
    .filter((line, index, all) => line && line !== text && all.indexOf(line) === index);
  return [text, ...lines].join(' ');
}

export function conflictCodes(conflicts: readonly ExamConflict[]): Set<string> {
  return new Set(conflicts.flatMap((item) => (item.second ? [item.first, item.second] : [item.first])));
}

export function examSeatsText(registered: number, capacity: number): string {
  return `${registered} / ${capacity} seats`;
}

export function seatsAssignedText(count: number): string {
  if (count === 0) return 'No new seat numbers were needed.';
  return `${count} seat number${count === 1 ? '' : 's'} assigned.`;
}

export function passRateTone(rate: number): string {
  return rate >= 85 ? 'status-active' : rate >= 70 ? 'status-warn' : 'status-danger';
}

export function markText(value: number | null): string {
  return value === null ? EMPTY_VALUE : String(value);
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function correctionTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.getDate()} ${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function statisticsTermText(term: { academicYear: string; termName: string }): string {
  return `${term.termName} Term ${term.academicYear}`;
}

export const ALL_CHANGES_SAVED = 'All changes are saved.';
