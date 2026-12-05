import { UserRole } from '../models';
import { roleHome } from '../core/auth/role-home';
import { NAV_BY_ROLE, activeNavItem, navTestId } from './nav-config';

describe('navigation config', () => {
  it.each([
    ['Student', 9],
    ['Instructor', 7],
    ['CollegeAdmin', 12],
    ['UniversityAdmin', 6],
  ] as const)('%s has %i items', (role, count) => {
    expect(NAV_BY_ROLE[role].length).toBe(count);
  });

  it.each(Object.keys(NAV_BY_ROLE) as UserRole[])('%s starts with Dashboard at the role home and keeps every path under the role prefix', (role) => {
    const items = NAV_BY_ROLE[role];
    const home = roleHome(role);
    const prefix = home.slice(0, home.lastIndexOf('/') + 1);
    expect(items[0].label).toBe('Dashboard');
    expect(items[0].path).toBe(home);
    expect(items.every((item) => item.path.startsWith(prefix))).toBe(true);
    expect(new Set(items.map((item) => item.path)).size).toBe(items.length);
  });

  it('keeps the prototype labels and order for the student', () => {
    expect(NAV_BY_ROLE.Student.map((item) => item.label)).toEqual([
      'Dashboard', 'My profile', 'Registration', 'Registration form', 'Schedule', 'Attendance', 'Academic Results', 'Exam Schedule', 'Transcript',
    ]);
  });
});

describe('activeNavItem', () => {
  const items = NAV_BY_ROLE.CollegeAdmin;

  it('matches the exact path', () => {
    expect(activeNavItem(items, '/admin/college/students').label).toBe('Students');
  });

  it('matches a child path and ignores the query string', () => {
    expect(activeNavItem(items, '/admin/college/students/ST-2021-0842?tab=1').label).toBe('Students');
  });

  it('does not match a path that only shares the start of the name', () => {
    expect(activeNavItem(NAV_BY_ROLE.Student, '/student/registration-form').label).toBe('Registration form');
  });

  it('falls back to the first item when nothing matches', () => {
    expect(activeNavItem(items, '/somewhere/else').label).toBe('Dashboard');
  });
});

describe('navTestId', () => {
  it('lower-cases the label and replaces spaces with dashes', () => {
    expect(navTestId('Academic Results')).toBe('academic-results');
    expect(navTestId('My profile')).toBe('my-profile');
  });
});
