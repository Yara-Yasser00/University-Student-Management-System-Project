import { PERMISSION_OFF_TEXT } from '../../features/student/registration/registration-rules';
import { PermissionKey } from '../../models';
import { PERMISSION_OFF_SENTENCES, permissionSentence, refusedPermission, withPermissionSentence } from './permission-sentences';

const GENERIC = 'This action is turned off by the university administration.';
const disabled = { status: 403, code: 'permission_disabled', message: GENERIC };

describe('permission sentences (Yara, 4 Dec 2026)', () => {
  it('keeps the existing View attendance sentence, and every sentence follows its pattern', () => {
    expect(PERMISSION_OFF_SENTENCES['student.viewAttendance']).toBe('Viewing attendance is turned off by the University Admin.');
    expect(PERMISSION_OFF_SENTENCES['student.viewGrades']).toBe('Viewing results is turned off by the University Admin.');
    expect(PERMISSION_OFF_SENTENCES['student.registerCourses']).toBe('Course registration is turned off by the University Admin.');
    expect(PERMISSION_OFF_TEXT).toBe(PERMISSION_OFF_SENTENCES['student.registerCourses']);
    for (const sentence of Object.values(PERMISSION_OFF_SENTENCES)) expect(sentence).toMatch(/^[A-Z].+ is turned off by the University Admin\.$/);
  });

  it('covers the Student, Instructor and College Admin permissions that lock an action', () => {
    const keys: PermissionKey[] = [
      'student.registerCourses', 'student.editContact', 'student.viewAttendance', 'student.viewGrades', 'student.viewExams',
      'instructor.recordAttendance', 'instructor.editCompletedAttendance', 'instructor.enterGrades', 'instructor.submitGrades',
      'college.manageStudents', 'college.manageInstructors', 'college.assignAdvisors', 'college.manageDepartments', 'college.manageCourses',
      'college.editRules', 'college.lectureSchedule', 'college.registrationPeriod', 'college.overrideRegistration', 'college.exams',
      'college.approveResults', 'college.publishResults', 'college.correctGrades',
    ];
    for (const key of keys) expect(PERMISSION_OFF_SENTENCES[key], key).toBeTruthy();
  });

  it('a 403 permission_disabled gets the sentence of the key; the rest of the error is kept', () => {
    const error = { ...disabled, details: { a: 1 } };
    expect(withPermissionSentence(error, 'college.exams')).toEqual({ ...error, message: 'Scheduling and publishing exams is turned off by the University Admin.' });
    expect(error.message).toBe(GENERIC);
    expect(permissionSentence(disabled, 'instructor.enterGrades')).toBe('Entering grades is turned off by the University Admin.');
  });

  it('other 403 codes, other statuses, other values and a key without a sentence keep the API message', () => {
    for (const error of [
      { status: 403, code: 'forbidden', message: 'College Admins only.' },
      { status: 403, code: 'account_inactive', message: 'This account is inactive.' },
      { status: 409, code: 'permission_disabled', message: 'x' },
      { status: 0, code: 'network_error', message: 'y' },
    ]) {
      expect(withPermissionSentence(error, 'college.exams')).toBe(error);
      expect(permissionSentence(error, 'college.exams')).toBeNull();
    }
    expect(withPermissionSentence('text', 'college.exams')).toBe('text');
    expect(withPermissionSentence(disabled, 'student.downloadTranscript')).toBe(disabled);
    expect(permissionSentence(disabled, 'instructor.exportRoster')).toBeNull();
  });

  it('refusedPermission: the first key the list shows as off, else the last (most particular) key', () => {
    const on = new Set<PermissionKey>(['college.manageStudents']);
    expect(refusedPermission(['college.manageStudents', 'college.assignAdvisors'], (key) => on.has(key))).toBe('college.assignAdvisors');
    on.add('college.assignAdvisors');
    expect(refusedPermission(['college.manageStudents', 'college.assignAdvisors'], (key) => on.has(key))).toBe('college.assignAdvisors');
    expect(refusedPermission(['college.manageStudents', 'college.assignAdvisors'], () => false)).toBe('college.manageStudents');
  });
});
