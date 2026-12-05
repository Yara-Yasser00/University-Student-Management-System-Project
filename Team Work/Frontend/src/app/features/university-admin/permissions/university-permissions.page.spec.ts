import { resetMockPermissions } from '../../college-admin/testing/mock-university-stats-permissions';
import { UNIVERSITY_FORBIDDEN, renderUniversityPage } from '../university-admin.testing';
import { NO_CHANGES_YET, PERMISSIONS_SAVED, UniversityPermissionsPage } from './university-permissions.page';

const PERMISSIONS = /^\/university\/permissions$/;
const LOG = /^\/university\/permissions\/change-log$/;
type Body = Record<string, unknown>;

describe('UniversityPermissionsPage', () => {
  const render = (options: Parameters<typeof renderUniversityPage>[1] = {}) =>
    renderUniversityPage(UniversityPermissionsPage, {
      ...options,
      prepare: (api) => {
        resetMockPermissions();
        options.prepare?.(api);
      },
    });
  const checked = (page: ReturnType<typeof render>, key: string) => page.id(`switch-${key}`)!.getAttribute('aria-checked');
  const disabled = (page: ReturnType<typeof render>, key: string) => page.id<HTMLButtonElement>(`switch-${key}`)!.disabled;

  it('main state: one load of each list, three tabs with captions, groups in API order, Required tags, the change log', () => {
    const page = render();
    expect(page.api.callsTo('GET', '/university/permissions').length).toBe(1);
    expect(page.api.callsTo('GET', '/university/permissions/change-log')[0].query).toEqual({ page: '1', pageSize: '30' });
    expect(page.text('text-tab-caption-Student')).toBe('9 of 9 on');
    expect(page.text('text-tab-caption-Instructor')).toBe('6 of 7 on');
    expect(page.text('text-tab-caption-CollegeAdmin')).toBe('14 of 14 on');
    expect(page.all('section.uni-perm-group h2').map((h) => h.textContent)).toEqual(['Profile', 'Registration', 'Academic records']);
    expect(page.all('section.uni-perm-group .eyebrow')[0].textContent).toBe('Student');
    expect(page.id('row-perm-student.viewProfile')!.querySelector('[data-testid="tag-required"]')).not.toBeNull();
    expect(disabled(page, 'student.viewProfile')).toBe(true);
    expect(page.id('switch-student.viewProfile')!.getAttribute('aria-label')).toBe('View profile');
    expect(page.all('[data-testid^="row-log-"]').length).toBe(2);
    page.click('tab-perm-CollegeAdmin');
    expect(page.all('section.uni-perm-group h2').map((h) => h.textContent)).toEqual(['People', 'Structure', 'Scheduling', 'Results', 'Reports']);
    expect(page.all('section.uni-perm-group .eyebrow')[0].textContent).toBe('College Admin');
    expect(page.api.callsTo('GET', '/university/permissions').length).toBe(1);
    expect(page.id('savebar-permissions')).toBeNull();
  });

  it('the captions, the Unsaved tag and the save bar follow the draft; a locked row cannot be switched', () => {
    const page = render();
    page.click('switch-student.viewProfile');
    expect(checked(page, 'student.viewProfile')).toBe('true');
    page.click('switch-student.editContact');
    expect(checked(page, 'student.editContact')).toBe('false');
    expect(page.text('text-tab-caption-Student')).toBe('8 of 9 on');
    expect(page.id('row-perm-student.editContact')!.querySelector('[data-testid="tag-unsaved"]')).not.toBeNull();
    expect(page.text('text-unsaved-count')).toBe('1 unsaved change');
    page.click('switch-student.viewAttendance');
    expect(page.text('text-unsaved-count')).toBe('2 unsaved changes');
  });

  it('a parent switched off takes its child with it (notice, blocked child), and Save sends both rows', () => {
    const page = render();
    page.click('tab-perm-Instructor');
    expect(page.text('row-perm-instructor.submitGrades')).toContain('Requires “Enter grades”');
    page.click('switch-instructor.enterGrades');
    expect(page.text('notice-permissions-dependents')).toBe('“Submit grades to college” was also turned off because it depends on “Enter grades”.');
    expect(checked(page, 'instructor.submitGrades')).toBe('false');
    expect(disabled(page, 'instructor.submitGrades')).toBe(true);
    expect(page.id('row-perm-instructor.submitGrades')!.querySelector('.uni-requires.blocked')).not.toBeNull();
    expect(page.text('text-tab-caption-Instructor')).toBe('4 of 7 on');
    page.click('switch-instructor.viewAdvisees');
    expect(page.id('notice-permissions-dependents')).toBeNull();
    page.click('switch-instructor.viewAdvisees');
    page.click('button-save-permissions');
    expect(page.text('dialog-confirm')).toContain('These changes apply to every college immediately.');
    expect(page.all('[data-testid="list-permission-changes"] li').length).toBe(2);
    page.click('button-confirm');
    expect(page.api.callsTo('PUT', '/university/permissions')[0].body).toEqual({
      changes: [{ permissionKey: 'instructor.enterGrades', isEnabled: false }, { permissionKey: 'instructor.submitGrades', isEnabled: false }],
    });
  });

  it('a good save: the saved state is the answer, the log reloads, the pop-up closes and the notice shows', () => {
    const page = render();
    page.click('switch-student.editContact');
    page.click('button-save-permissions');
    page.click('button-confirm');
    expect(page.id('dialog-confirm')).toBeNull();
    expect(page.text('notice-permissions-saved')).toBe(PERMISSIONS_SAVED);
    expect(page.id('savebar-permissions')).toBeNull();
    expect(page.text('text-tab-caption-Student')).toBe('8 of 9 on');
    expect(page.api.callsTo('GET', '/university/permissions/change-log').length).toBe(2);
    expect(page.all('[data-testid^="row-log-"]').length).toBe(3);
    expect(page.all('[data-testid^="row-log-"]')[0].textContent).toContain('Turned off');
    expect(page.all('[data-testid^="row-log-"]')[0].textContent).toContain('Edit contact details');
  });

  it('Reset to defaults changes the draft only (no call); Discard returns to the saved state', () => {
    const page = render({
      prepare: (api) => api.changes.push({ pattern: PERMISSIONS, change: (body) => ({ ...body, permissions: (body['permissions'] as Body[]).map((row) => (row['permissionKey'] === 'instructor.editCompletedAttendance' ? { ...row, isEnabled: true } : row)) }) }),
    });
    expect(page.text('text-tab-caption-Instructor')).toBe('7 of 7 on');
    page.click('button-reset-permissions');
    expect(page.text('dialog-confirm')).toContain('Reset all permissions to defaults?');
    page.click('button-confirm');
    expect(page.text('text-tab-caption-Instructor')).toBe('6 of 7 on');
    expect(page.text('text-unsaved-count')).toBe('1 unsaved change');
    expect(page.api.calls.filter((call) => call.method !== 'GET')).toEqual([]);
    page.click('button-discard-permissions');
    expect(page.text('text-tab-caption-Instructor')).toBe('7 of 7 on');
    expect(page.id('savebar-permissions')).toBeNull();
  });

  it('a 400 shows the changes sentence above the groups and keeps the draft', () => {
    const page = render();
    page.click('switch-student.editContact');
    page.api.fail(PERMISSIONS, { status: 400, code: 'validation_error', message: 'Check the changes.', fieldErrors: { changes: 'View profile is locked and cannot be switched off.' } });
    page.click('button-save-permissions');
    page.click('button-confirm');
    expect(page.text('notice-permissions-save-error')).toBe('View profile is locked and cannot be switched off.');
    expect(page.text('text-unsaved-count')).toBe('1 unsaved change');
    expect(checked(page, 'student.editContact')).toBe('false');
  });

  it('a 403 on save shows the API message', () => {
    const page = render();
    page.click('switch-student.editContact');
    page.api.fail(PERMISSIONS, UNIVERSITY_FORBIDDEN);
    page.click('button-save-permissions');
    page.click('button-confirm');
    expect(page.text('notice-permissions-save-error')).toBe('University Admins only.');
  });

  it('an empty change log says "No changes yet."', () => {
    const page = render({ prepare: (api) => api.changes.push({ pattern: LOG, change: (body) => ({ ...body, items: [], totalCount: 0 }) }) });
    expect(page.text('text-change-log-empty')).toBe(NO_CHANGES_YET);
  });

  it('the change log writes CollegeAdmin as College Admin and the Cairo date', () => {
    const page = render();
    const first = page.all('[data-testid^="row-log-"]')[0].textContent ?? '';
    expect(first).toContain('02 Oct 2026, 10:14');
    expect(page.all('[data-testid^="row-log-"]').map((row) => row.textContent).join(' ')).not.toContain('CollegeAdmin');
  });

  it('a load error shows Try again, which loads again', () => {
    const page = render({ prepare: (api) => api.fail(PERMISSIONS) });
    expect(page.text('text-permissions-error')).toContain('Try again');
    page.api.clear();
    page.click('button-permissions-retry');
    expect(page.text('text-tab-caption-Student')).toBe('9 of 9 on');
  });
});
