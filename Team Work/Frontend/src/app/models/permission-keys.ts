export const STUDENT_PERMISSION_KEYS = [
  'student.viewProfile',
  'student.editContact',
  'student.registerCourses',
  'student.printRegistration',
  'student.viewSchedule',
  'student.viewAttendance',
  'student.viewGrades',
  'student.viewExams',
  'student.downloadTranscript',
] as const;

export const INSTRUCTOR_PERMISSION_KEYS = [
  'instructor.editContact',
  'instructor.recordAttendance',
  'instructor.editCompletedAttendance',
  'instructor.enterGrades',
  'instructor.submitGrades',
  'instructor.viewAdvisees',
  'instructor.exportRoster',
] as const;

export const COLLEGE_ADMIN_PERMISSION_KEYS = [
  'college.manageStudents',
  'college.manageInstructors',
  'college.assignAdvisors',
  'college.manageDepartments',
  'college.manageCourses',
  'college.editRules',
  'college.lectureSchedule',
  'college.registrationPeriod',
  'college.overrideRegistration',
  'college.exams',
  'college.approveResults',
  'college.publishResults',
  'college.correctGrades',
  'college.viewStatistics',
] as const;

export type PermissionKey =
  | (typeof STUDENT_PERMISSION_KEYS)[number]
  | (typeof INSTRUCTOR_PERMISSION_KEYS)[number]
  | (typeof COLLEGE_ADMIN_PERMISSION_KEYS)[number];

export const ALL_PERMISSION_KEYS: readonly PermissionKey[] = [
  ...STUDENT_PERMISSION_KEYS,
  ...INSTRUCTOR_PERMISSION_KEYS,
  ...COLLEGE_ADMIN_PERMISSION_KEYS,
];
