import {
  ALL_PERMISSION_KEYS,
  COLLEGE_ADMIN_PERMISSION_KEYS,
  INSTRUCTOR_PERMISSION_KEYS,
  STUDENT_PERMISSION_KEYS,
} from './permission-keys';

describe('permission keys', () => {
  it('has 9 student, 7 instructor and 14 college admin keys, 30 in total', () => {
    expect(STUDENT_PERMISSION_KEYS.length).toBe(9);
    expect(INSTRUCTOR_PERMISSION_KEYS.length).toBe(7);
    expect(COLLEGE_ADMIN_PERMISSION_KEYS.length).toBe(14);
    expect(ALL_PERMISSION_KEYS.length).toBe(30);
  });

  it('has no duplicated key', () => {
    expect(new Set(ALL_PERMISSION_KEYS).size).toBe(ALL_PERMISSION_KEYS.length);
  });

  it('does not contain the removed key student.dropCourses', () => {
    expect(ALL_PERMISSION_KEYS as readonly string[]).not.toContain('student.dropCourses');
  });

  it('prefixes every key with its role', () => {
    expect(STUDENT_PERMISSION_KEYS.every((key) => key.startsWith('student.'))).toBe(true);
    expect(INSTRUCTOR_PERMISSION_KEYS.every((key) => key.startsWith('instructor.'))).toBe(true);
    expect(COLLEGE_ADMIN_PERMISSION_KEYS.every((key) => key.startsWith('college.'))).toBe(true);
  });
});
