export const EntityStatus = { Active: 'Active', Inactive: 'Inactive' } as const;
export type EntityStatus = (typeof EntityStatus)[keyof typeof EntityStatus];

export const RoomType = {
  LectureHall: 'LectureHall',
  Classroom: 'Classroom',
  Lab: 'Lab',
  ExamHall: 'ExamHall',
} as const;
export type RoomType = (typeof RoomType)[keyof typeof RoomType];

const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  LectureHall: 'Lecture hall',
  Classroom: 'Classroom',
  Lab: 'Lab',
  ExamHall: 'Exam hall',
};

export function roomTypeLabel(type: RoomType): string {
  return ROOM_TYPE_LABELS[type];
}

export const UserRole = {
  Student: 'Student',
  Instructor: 'Instructor',
  CollegeAdmin: 'CollegeAdmin',
  UniversityAdmin: 'UniversityAdmin',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const AcademicLevel = {
  Freshman: 'Freshman',
  Sophomore: 'Sophomore',
  Junior: 'Junior',
  Senior: 'Senior',
} as const;
export type AcademicLevel = (typeof AcademicLevel)[keyof typeof AcademicLevel];

export const ACADEMIC_LEVEL_ORDER: readonly AcademicLevel[] = [
  AcademicLevel.Freshman,
  AcademicLevel.Sophomore,
  AcademicLevel.Junior,
  AcademicLevel.Senior,
];

export function isGeneralDivisionLevel(level: AcademicLevel): boolean {
  return level === AcademicLevel.Freshman || level === AcademicLevel.Sophomore;
}

export const AcademicStatus = {
  Continuing: 'Continuing',
  Graduated: 'Graduated',
  Suspended: 'Suspended',
  Withdrawn: 'Withdrawn',
} as const;
export type AcademicStatus = (typeof AcademicStatus)[keyof typeof AcademicStatus];

export const StaffType = { Instructor: 'Instructor', TeachingAssistant: 'TeachingAssistant' } as const;
export type StaffType = (typeof StaffType)[keyof typeof StaffType];

export const AcademicRank = {
  Professor: 'Professor',
  AssociateProfessor: 'AssociateProfessor',
  Lecturer: 'Lecturer',
  AssistantLecturer: 'AssistantLecturer',
  TeachingAssistant: 'TeachingAssistant',
} as const;
export type AcademicRank = (typeof AcademicRank)[keyof typeof AcademicRank];

const ACADEMIC_RANK_LABELS: Record<AcademicRank, string> = {
  Professor: 'Professor',
  AssociateProfessor: 'Associate Professor',
  Lecturer: 'Lecturer',
  AssistantLecturer: 'Assistant Lecturer',
  TeachingAssistant: 'Teaching Assistant',
};

export function academicRankLabel(rank: AcademicRank): string {
  return ACADEMIC_RANK_LABELS[rank] ?? rank;
}

export const AdminType = { University: 'University', College: 'College' } as const;
export type AdminType = (typeof AdminType)[keyof typeof AdminType];

export const TermName = { First: 'First', Second: 'Second', Summer: 'Summer' } as const;
export type TermName = (typeof TermName)[keyof typeof TermName];

export const ActivityType = { Section: 'Section', Lab: 'Lab', None: 'None' } as const;
export type ActivityType = (typeof ActivityType)[keyof typeof ActivityType];

export const GroupType = { Section: 'Section', Lab: 'Lab' } as const;
export type GroupType = (typeof GroupType)[keyof typeof GroupType];

export const WeekDay = { Sat: 'Sat', Sun: 'Sun', Mon: 'Mon', Tue: 'Tue', Wed: 'Wed', Thu: 'Thu' } as const;
export type WeekDay = (typeof WeekDay)[keyof typeof WeekDay];

export const ResultStatus = {
  Draft: 'Draft',
  Submitted: 'Submitted',
  Approved: 'Approved',
  Returned: 'Returned',
  Published: 'Published',
} as const;
export type ResultStatus = (typeof ResultStatus)[keyof typeof ResultStatus];

export const PublicationStatus = {
  Draft: 'Draft',
  Published: 'Published',
  UnpublishedChanges: 'UnpublishedChanges',
} as const;
export type PublicationStatus = (typeof PublicationStatus)[keyof typeof PublicationStatus];

export const ManualOverride = { None: 'None', ForcedClosed: 'ForcedClosed', ForcedOpen: 'ForcedOpen' } as const;
export type ManualOverride = (typeof ManualOverride)[keyof typeof ManualOverride];

export const AdvisorDecision = {
  AwaitingSignature: 'AwaitingSignature',
  Approved: 'Approved',
  ChangesRequested: 'ChangesRequested',
} as const;
export type AdvisorDecision = (typeof AdvisorDecision)[keyof typeof AdvisorDecision];

export const AttendanceStatus = { Present: 'Present', Late: 'Late', Absent: 'Absent' } as const;
export type AttendanceStatus = (typeof AttendanceStatus)[keyof typeof AttendanceStatus];

export const ExamType = { Midterm: 'Midterm', Final: 'Final' } as const;
export type ExamType = (typeof ExamType)[keyof typeof ExamType];

export const GradeComponent = {
  Attendance: 'Attendance',
  Practical: 'Practical',
  Midterm: 'Midterm',
  Oral: 'Oral',
  Final: 'Final',
} as const;
export type GradeComponent = (typeof GradeComponent)[keyof typeof GradeComponent];

export const RegistrationStatus = { Scheduled: 'Scheduled', Open: 'Open', Closed: 'Closed' } as const;
export type RegistrationStatus = (typeof RegistrationStatus)[keyof typeof RegistrationStatus];

export const LoginPortal = { Student: 'student', Instructor: 'instructor', Admin: 'admin' } as const;
export type LoginPortal = (typeof LoginPortal)[keyof typeof LoginPortal];

export const MeetingType = { Lecture: 'Lecture', Section: 'Section', Lab: 'Lab' } as const;
export type MeetingType = (typeof MeetingType)[keyof typeof MeetingType];

export const StudentActivityType = {
  RegistrationSaved: 'RegistrationSaved',
  ExamsPublished: 'ExamsPublished',
  ResultsPublished: 'ResultsPublished',
} as const;
export type StudentActivityType = (typeof StudentActivityType)[keyof typeof StudentActivityType];


export const NotificationType = {
  RegistrationForm: 'RegistrationForm',
  Results: 'Results',
  GradeCorrection: 'GradeCorrection',
  General: 'General',
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];
