import { PermissionKey } from '../../models';
import { isApiError } from './api-error';

export const PERMISSION_DISABLED_CODE = 'permission_disabled';

export const REGISTRATION_OFF_SENTENCE = 'Course registration is turned off by the University Admin.';

export const PERMISSION_OFF_SENTENCES: Readonly<Partial<Record<PermissionKey, string>>> = {
  'student.registerCourses': REGISTRATION_OFF_SENTENCE,
  'student.editContact': 'Editing contact details is turned off by the University Admin.',
  'student.viewAttendance': 'Viewing attendance is turned off by the University Admin.',
  'student.viewGrades': 'Viewing results is turned off by the University Admin.',
  'student.viewExams': 'Viewing the exam schedule is turned off by the University Admin.',
  'instructor.editContact': 'Editing contact details is turned off by the University Admin.',
  'instructor.recordAttendance': 'Recording attendance is turned off by the University Admin.',
  'instructor.editCompletedAttendance': 'Editing completed attendance is turned off by the University Admin.',
  'instructor.enterGrades': 'Entering grades is turned off by the University Admin.',
  'instructor.submitGrades': 'Submitting grades is turned off by the University Admin.',
  'instructor.viewAdvisees': 'Viewing advisee records is turned off by the University Admin.',
  'college.manageStudents': 'Managing students is turned off by the University Admin.',
  'college.manageInstructors': 'Managing instructors is turned off by the University Admin.',
  'college.assignAdvisors': 'Assigning academic advisors is turned off by the University Admin.',
  'college.manageDepartments': 'Managing departments is turned off by the University Admin.',
  'college.manageCourses': 'Managing courses is turned off by the University Admin.',
  'college.editRules': 'Editing the academic rules is turned off by the University Admin.',
  'college.lectureSchedule': 'Editing the lecture schedule is turned off by the University Admin.',
  'college.registrationPeriod': 'Changing the registration period is turned off by the University Admin.',
  'college.overrideRegistration': 'Overriding the registration period is turned off by the University Admin.',
  'college.exams': 'Scheduling and publishing exams is turned off by the University Admin.',
  'college.approveResults': 'Approving and returning results is turned off by the University Admin.',
  'college.publishResults': 'Publishing results is turned off by the University Admin.',
  'college.correctGrades': 'Correcting grades is turned off by the University Admin.',
};

export function withPermissionSentence<T>(error: T, key: PermissionKey): T {
  const sentence = permissionSentence(error, key);
  return sentence && isApiError(error) ? ({ ...error, message: sentence } as T) : error;
}

export function permissionSentence(error: unknown, key: PermissionKey): string | null {
  if (!isApiError(error) || error.status !== 403 || error.code !== PERMISSION_DISABLED_CODE) return null;
  return PERMISSION_OFF_SENTENCES[key] ?? null;
}

export function refusedPermission(keys: readonly [PermissionKey, ...PermissionKey[]], can: (key: PermissionKey) => boolean): PermissionKey {
  return keys.find((key) => !can(key)) ?? keys[keys.length - 1];
}
