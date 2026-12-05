import { AcademicLevel, ActivityType, AttendanceStatus, MeetingType, WeekDay } from './enums';

export interface ScheduleStudent {
  loginID: string;
  nameEn: string;
  departmentName: string | null;
  level: AcademicLevel;
}

export interface ScheduleMeeting {
  offeringID: number;
  courseCode: string;
  courseName: string;
  type: MeetingType;
  groupNumber: number | null;
  day: WeekDay;
  startTime: string;
  endTime: string;
  roomCode: string;
  instructorName: string;
}

export interface ScheduleView {
  student: ScheduleStudent;
  advisor: { name: string; email: string } | null;
  registrationSavedAt: string | null;
  meetings: ScheduleMeeting[];
}

export const AttendanceLevel = { Good: 'Good', Warning: 'Warning', AtRisk: 'AtRisk' } as const;
export type AttendanceLevel = (typeof AttendanceLevel)[keyof typeof AttendanceLevel];

export interface AttendanceSession {
  sessionType: MeetingType;
  sessionNumber: number;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: AttendanceStatus;
}

export interface AttendanceCourse {
  offeringID: number;
  courseCode: string;
  courseName: string;
  creditHours: number;
  activityType: ActivityType;
  percent: number;
  status: AttendanceLevel | null;
  present: number;
  late: number;
  absent: number;
  attended: number;
  total: number;
  sessions: AttendanceSession[];
  deprived: boolean;
}

export interface AttendanceView {
  student: ScheduleStudent;
  advisor: { name: string } | null;
  courses: AttendanceCourse[];
}
