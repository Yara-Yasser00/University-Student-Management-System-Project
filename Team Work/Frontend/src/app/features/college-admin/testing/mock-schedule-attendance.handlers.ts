import {
  AttendanceCourse,
  AttendanceLevel,
  AttendanceSession,
  AttendanceStatus,
  AttendanceView,
  CurrentUser,
  ScheduleMeeting,
  ScheduleView,
  WeekDay,
} from '../../../models';
import { MOCK_PERMISSION_DEFAULTS } from './mock-data';
import { attendanceLevelOf, isDeprived } from './mock-grading';
import { MockHandler, MockResult, ok, permissionDisabled } from './mock-http';
import { MockRegisteredCourse, advisorEmail, asStudent, mockRegisteredCourses, mockRegistrationSavedAt, mockScheduledCourses, recordOf } from './mock-registration.handlers';

const ATTENDANCE_TARGETS: Record<string, number> = {
  'IS 301': 85, 'CS 315': 90, 'IS 320': 70, 'AI 220': 90, 'IS 330': 95, 'CS 340': 80, 'MTH 220': 75, 'CS 101': 80, 'MTH 101': 85,
};
const DEFAULT_TARGET = 82;
const NO_SESSIONS_YET = ['IS 110'];
const SESSIONS_WITH_GROUP = 20;
const SESSIONS_LECTURE_ONLY = 15;
const TERM_START_UTC = Date.UTC(2026, 8, 26);
const DAY_OFFSET: Record<WeekDay, number> = { Sat: 0, Sun: 1, Mon: 2, Tue: 3, Wed: 4, Thu: 5 };

function studentOf(user: CurrentUser) {
  const record = recordOf(user.loginID);
  return { loginID: user.loginID, nameEn: user.nameEn, departmentName: record.departmentName, level: record.level };
}

export function mockScheduleView(user: CurrentUser): ScheduleView {
  const record = recordOf(user.loginID);
  const meetings: ScheduleMeeting[] = mockScheduledCourses(user.loginID).flatMap((course) => {
    const lecture: ScheduleMeeting = {
      offeringID: course.offeringID,
      courseCode: course.code,
      courseName: course.name,
      type: 'Lecture',
      groupNumber: null,
      day: course.lecture.day,
      startTime: course.lecture.startTime,
      endTime: course.lecture.endTime,
      roomCode: course.lecture.roomCode,
      instructorName: course.lecture.instructorName,
    };
    if (!course.group) return [lecture];
    const group: ScheduleMeeting = {
      offeringID: course.offeringID,
      courseCode: course.code,
      courseName: course.name,
      type: course.group.groupType,
      groupNumber: course.group.groupNumber,
      day: course.group.day,
      startTime: course.group.startTime,
      endTime: course.group.endTime,
      roomCode: course.group.roomCode,
      instructorName: course.group.taName,
    };
    return [group, lecture];
  });
  return {
    student: studentOf(user),
    advisor: record.advisorName ? { name: record.advisorName, email: advisorEmail(record.advisorName) } : null,
    registrationSavedAt: mockRegistrationSavedAt(user.loginID),
    meetings,
  };
}

function attendancePattern(code: string, total: number, attended: number): AttendanceStatus[] {
  let seed = [...code].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const order = Array.from({ length: total }, (_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const absent = total - attended;
  const late = Math.min(attended, 1 + (seed % 3));
  const result: AttendanceStatus[] = Array(total).fill('Present');
  order.slice(0, absent).forEach((index) => (result[index] = 'Absent'));
  order.slice(absent, absent + late).forEach((index) => (result[index] = 'Late'));
  return result;
}

function dateOf(day: WeekDay, week: number): string {
  return new Date(TERM_START_UTC + (DAY_OFFSET[day] + week * 7) * 86400000).toISOString().slice(0, 10);
}

export function levelOf(percent: number): AttendanceLevel {
  return attendanceLevelOf(percent);
}

function termSessionsOf(course: MockRegisteredCourse): number {
  return course.group ? SESSIONS_WITH_GROUP : SESSIONS_LECTURE_ONLY;
}

function sessionsOf(course: MockRegisteredCourse): AttendanceSession[] {
  if (NO_SESSIONS_YET.includes(course.code)) return [];
  const group = course.group;
  const total = group ? SESSIONS_WITH_GROUP : SESSIONS_LECTURE_ONLY;
  const target = ATTENDANCE_TARGETS[course.code] ?? DEFAULT_TARGET;
  const statuses = attendancePattern(course.code, total, Math.round((total * target) / 100));
  let lectureNo = 0;
  let groupNo = 0;
  const sessions = statuses.map((status, index) => {
    const isLecture = !group || index % 4 !== 3;
    const slot = isLecture ? course.lecture : group!;
    const sessionNumber = isLecture ? (lectureNo += 1) : (groupNo += 1);
    const week = isLecture ? sessionNumber - 1 : sessionNumber * 3 - 1;
    return {
      sessionType: isLecture ? 'Lecture' : group!.groupType,
      sessionNumber,
      sessionDate: dateOf(slot.day, week),
      startTime: slot.startTime,
      endTime: slot.endTime,
      status,
    } satisfies AttendanceSession;
  });
  return sessions.sort((a, b) => a.sessionDate.localeCompare(b.sessionDate) || a.startTime.localeCompare(b.startTime));
}

export function mockAttendanceView(user: CurrentUser): AttendanceView {
  const record = recordOf(user.loginID);
  const courses: AttendanceCourse[] = mockRegisteredCourses(user.loginID).map((course) => {
    const sessions = sessionsOf(course);
    const count = (status: AttendanceStatus) => sessions.filter((session) => session.status === status).length;
    const present = count('Present');
    const late = count('Late');
    const absent = count('Absent');
    const attended = present + late;
    const total = sessions.length;
    const percent = total ? Math.round((attended / total) * 100) : 0;
    return {
      offeringID: course.offeringID,
      courseCode: course.code,
      courseName: course.name,
      creditHours: course.credits,
      activityType: course.activity,
      percent,
      status: total ? levelOf(percent) : null,
      present,
      late,
      absent,
      attended,
      total,
      sessions,
      deprived: isDeprived(absent, termSessionsOf(course)),
    };
  });
  return { student: studentOf(user), advisor: record.advisorName ? { name: record.advisorName } : null, courses };
}

function allowed(key: 'student.viewSchedule' | 'student.viewAttendance'): MockResult | null {
  return MOCK_PERMISSION_DEFAULTS[key] ? null : permissionDisabled();
}

export const mockScheduleAttendanceHandlers: MockHandler[] = [
  {
    method: 'GET',
    urlPattern: /^\/student\/schedule$/,
    handle: (request) => asStudent(request, (user) => allowed('student.viewSchedule') ?? ok(mockScheduleView(user))),
  },
  {
    method: 'GET',
    urlPattern: /^\/student\/attendance$/,
    handle: (request) => asStudent(request, (user) => allowed('student.viewAttendance') ?? ok(mockAttendanceView(user))),
  },
];
