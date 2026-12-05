import { REGISTRATION_OFF_SENTENCE } from '../../../core/api/permission-sentences';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  AvailableCourse,
  RegistrationStatus,
  RegistrationView,
  ScheduleConflict,
  WeekDay,
} from '../../../models';
import { TimetableEvent } from '../../../shared/timetable/timetable';
import { EMPTY_VALUE, dayName, shortTime } from '../student-format';

export const LEVEL_TABS: readonly AcademicLevel[] = ACADEMIC_LEVEL_ORDER;

export type GroupChoice = Readonly<Record<number, number | null>>;

export interface LocalConflict {
  first: TimetableEvent;
  second: TimetableEvent;
  start: string;
  end: string;
}

export interface ConflictDetails {
  firstName: string;
  firstCode: string;
  secondName: string;
  secondCode: string;
  day: string;
  from: string;
  to: string;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const CLOSED_NOTICE_TAIL = 'You can view courses, but adding, removing and saving are disabled.';
export const PERMISSION_OFF_TEXT = REGISTRATION_OFF_SENTENCE;

function fullDay(day: string): string {
  return dayName(day as WeekDay) ?? day;
}

export function formatMeeting(day: WeekDay, startTime: string, endTime: string): string {
  return `${day} · ${shortTime(startTime)}–${shortTime(endTime)}`;
}

export function groupTypeLabel(course: AvailableCourse): 'Section' | 'Lab' {
  return course.activityType === 'Lab' ? 'Lab' : 'Section';
}

export function groupOptionLabel(course: AvailableCourse, groupID: number): string {
  const group = course.groups.find((item) => item.groupID === groupID);
  if (!group) return '';
  return `${groupTypeLabel(course)} ${group.groupNumber} · ${group.day} ${shortTime(group.startTime)}–${shortTime(group.endTime)}`;
}

export function initialChoices(view: RegistrationView, previous: GroupChoice = {}): Record<number, number | null> {
  const registeredGroup = new Map(view.registered.map((item) => [item.offeringID, item.groupID]));
  const choice: Record<number, number | null> = {};
  for (const course of view.available) {
    if (!course.groups.length) {
      choice[course.offeringID] = null;
    } else if (registeredGroup.has(course.offeringID)) {
      choice[course.offeringID] = registeredGroup.get(course.offeringID) ?? null;
    } else {
      const kept = course.groups.find((item) => item.groupID === previous[course.offeringID] && item.seatsLeft > 0);
      choice[course.offeringID] = (kept ?? course.groups.find((item) => item.seatsLeft > 0))?.groupID ?? null;
    }
  }
  return choice;
}

export function registeredCourses(view: RegistrationView): AvailableCourse[] {
  const ids = new Set(view.registered.map((item) => item.offeringID));
  return view.available.filter((course) => ids.has(course.offeringID));
}

export function buildEvents(courses: readonly AvailableCourse[], choice: GroupChoice): TimetableEvent[] {
  return courses.flatMap((course) => {
    const lecture: TimetableEvent = {
      courseCode: course.courseCode,
      courseName: course.courseName,
      type: 'Lecture',
      day: fullDay(course.lecture.day),
      start: shortTime(course.lecture.startTime),
      end: shortTime(course.lecture.endTime),
      instructor: course.lecture.instructorName,
      room: course.lecture.roomCode,
    };
    const group = course.groups.find((item) => item.groupID === choice[course.offeringID]);
    if (!group) return [lecture];
    return [
      lecture,
      {
        courseCode: course.courseCode,
        courseName: course.courseName,
        type: group.groupType,
        group: group.groupNumber,
        day: fullDay(group.day),
        start: shortTime(group.startTime),
        end: shortTime(group.endTime),
        instructor: group.taName,
        room: group.roomCode,
      },
    ];
  });
}

export function findConflict(events: readonly TimetableEvent[]): LocalConflict | null {
  for (let i = 0; i < events.length; i += 1) {
    for (let j = i + 1; j < events.length; j += 1) {
      const first = events[i];
      const second = events[j];
      if (first.day !== second.day || first.start >= second.end || second.start >= first.end) continue;
      const start = first.start > second.start ? first.start : second.start;
      const end = first.end < second.end ? first.end : second.end;
      return { first, second, start, end };
    }
  }
  return null;
}

export function localConflictDetails(conflict: LocalConflict): ConflictDetails {
  return {
    firstName: conflict.first.courseName,
    firstCode: conflict.first.courseCode,
    secondName: conflict.second.courseName,
    secondCode: conflict.second.courseCode,
    day: conflict.first.day,
    from: conflict.start,
    to: conflict.end,
  };
}

export function serverConflictDetails(conflict: ScheduleConflict, available: readonly AvailableCourse[]): ConflictDetails {
  const nameOf = (code: string) => available.find((course) => course.courseCode === code)?.courseName ?? code;
  return {
    firstName: nameOf(conflict.first),
    firstCode: conflict.first,
    secondName: nameOf(conflict.second),
    secondCode: conflict.second,
    day: fullDay(conflict.day),
    from: shortTime(conflict.from),
    to: shortTime(conflict.to),
  };
}

export function coursesOfLevel(available: readonly AvailableCourse[], level: AcademicLevel): AvailableCourse[] {
  return available.filter((course) => course.level === level);
}

export function levelIndex(level: AcademicLevel): number {
  return Math.max(0, LEVEL_TABS.indexOf(level));
}

export function isPreviousLevel(tab: AcademicLevel, studentLevel: AcademicLevel): boolean {
  return LEVEL_TABS.indexOf(tab) < levelIndex(studentLevel);
}

export function previousLevelNote(courses: readonly AvailableCourse[]): string {
  const count = courses.length;
  const allFailed = courses.every((course) => course.timesFailed > 0);
  return `${count === 1 ? 'One' : count} outstanding ${allFailed ? 'failed ' : ''}course${count === 1 ? ' is' : 's are'} shown for this previous level.`;
}

export function noticeDate(value: string | null): string {
  if (!value) return EMPTY_VALUE;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return value;
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
}

export function closedNotice(status: RegistrationStatus, permissionOn: boolean, opensAt: string | null): string | null {
  if (permissionOn && status === 'Open') return null;
  let first: string;
  if (!permissionOn) first = PERMISSION_OFF_TEXT;
  else if (status === 'Scheduled') first = `Registration is scheduled · Opens on ${noticeDate(opensAt)}.`;
  else first = 'Registration is closed.';
  return `${first} ${CLOSED_NOTICE_TAIL}`;
}

