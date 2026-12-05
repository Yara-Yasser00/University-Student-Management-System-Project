import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';

import { collegeState } from '../testing/mock-college-admin-data';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeDepartmentsPage } from './college-departments.page';
import { DEPARTMENT_REQUIRED_MESSAGE } from './department-form-dialog';

describe('CollegeDepartmentsPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeDepartmentsPage, options);
  const rows = (element: HTMLElement) => [...element.querySelectorAll('[data-testid^="row-department-"]')];

  it('shows the heading, the count and the columns; one request with pageSize 200', () => {
    const { element, text, api } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Departments');
    expect(element.querySelector('.page-header')?.textContent).toContain('Departments, their heads, students and courses. Department students are Junior and Senior; Freshman and Sophomore students are in the General Division.');
    expect([...element.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Department', 'Head of Department', 'Students', 'Courses', 'Instructors', 'Status', 'Actions']);
    expect(rows(element).length).toBe(4);
    expect(text('text-department-count')).toBe('4 departments');
    expect(api.callsTo('GET', '/college/departments')[0].query).toEqual({ pageSize: '200' });
  });

  it('a row: person cell with the code, head, counts and status; a dash when there is no head', () => {
    const { id } = render({ prepare: () => (collegeState.departments[2].headStaffID = null) });
    const cells = [...id('row-department-2')!.querySelectorAll('td')].map((td) => td.textContent?.trim());
    expect(cells[0]).toContain('Information Systems');
    expect(cells[0]).toContain('IS');
    expect(cells[1]).toBe('Dr. Amr Nassar');
    expect(cells[3]).toBe('12');
    expect(cells[5]).toBe('Active');
    expect(id('row-department-3')!.querySelectorAll('td')[1].textContent?.trim()).toBe('—');
  });

  it('the search is sent to the API; the singular count and the empty state', () => {
    const { type, text, api, element } = render();
    type('input-department-search', 'nassar');
    expect(api.calls.at(-1)!.query).toEqual({ search: 'nassar', pageSize: '200' });
    expect(text('text-department-count')).toBe('1 department');
    type('input-department-search', 'zzz');
    expect(rows(element).length).toBe(0);
    expect(element.textContent).toContain('No departments found');
  });

  it('View opens the record', () => {
    const { click, navigated } = render();
    click('button-view-department-2');
    expect(navigated).toEqual(['/admin/college/departments/2']);
  });

  it('Deactivate and Activate ask first, then reload the list', () => {
    const { click, text, id } = render();
    click('button-toggle-department-3');
    expect(text('dialog-confirm')).toContain('Deactivate department?');
    expect(text('dialog-confirm')).toContain('Deactivating Information Technology hides it from new course offerings and student assignments.');
    click('button-confirm');
    expect(id('row-department-3')!.textContent).toContain('Inactive');
    click('button-toggle-department-3');
    expect(text('dialog-confirm')).toContain('Activating Information Technology makes it available again.');
    click('button-confirm');
    expect(id('row-department-3')!.textContent).toContain('Active');
  });

  it('ADM-FCAI-013: the buttons stay enabled and the API message shows in the notice', () => {
    const { click, text, id } = render({ loginID: 'ADM-FCAI-013' });
    expect(id<HTMLButtonElement>('button-add-department')!.disabled).toBe(false);
    click('button-toggle-department-1');
    click('button-confirm');
    expect(text('dialog-notice')).toContain(PERMISSION_OFF_SENTENCES['college.manageDepartments']!);
  });

  it('Add: no Head field; required check; POST sends code, name and a null head; the list reloads', () => {
    const { click, type, id, text, api, element } = render();
    click('button-add-department');
    expect(id('modal-department')!.textContent).toContain('Add department');
    expect(id('select-department-head')).toBeNull();
    click('button-save-department');
    expect(text('text-department-form-error')).toBe(DEPARTMENT_REQUIRED_MESSAGE);
    type('input-department-name', 'Data Science');
    type('input-department-code', 'ds');
    click('button-save-department');
    expect(api.callsTo('POST', '/college/departments')[0].body).toEqual({ code: 'DS', name: 'Data Science', headStaffID: null });
    expect(id('modal-department')).toBeNull();
    expect(rows(element).length).toBe(5);
  });

  it('Add: a taken code shows under the field', () => {
    const { click, type, text } = render();
    click('button-add-department');
    type('input-department-name', 'Copy');
    type('input-department-code', 'CS');
    click('button-save-department');
    expect(text('error-code')).toBe('This department code is already used.');
  });

  it('F5.5: Add has no Head field, so a headStaffID error shows in the pop-up notice', () => {
    const { click, type, text, api } = render();
    api.fail(/^\/college\/departments$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { headStaffID: 'A new department has no instructors yet.' } });
    click('button-add-department');
    type('input-department-name', 'Data Science');
    type('input-department-code', 'DS');
    click('button-save-department');
    expect(text('text-department-form-error')).toBe('A new department has no instructors yet.');
    expect(text('error-headStaffID')).toBeNull();
  });

  it('Add: 403 permission_disabled shows in the pop-up', () => {
    const locked = render({ loginID: 'ADM-FCAI-013' });
    locked.click('button-add-department');
    locked.type('input-department-name', 'Data Science');
    locked.type('input-department-code', 'DS');
    locked.click('button-save-department');
    expect(locked.text('text-department-form-error')).toBe(PERMISSION_OFF_SENTENCES['college.manageDepartments']!);
  });

  it('Edit: code disabled; the Head select has "No head" and the active instructors of the department; PUT never sends the code', () => {
    const { click, id, options, select, api } = render();
    click('button-edit-department-2');
    expect(id('modal-department')!.textContent).toContain('Edit department');
    expect(id<HTMLInputElement>('input-department-code')!.disabled).toBe(true);
    const heads = options('select-department-head');
    expect(heads[0]).toEqual(['', 'No head']);
    expect(heads.slice(1).map(([value]) => value).sort()).toEqual(['101', '102', '107', '113']);
    expect(id<HTMLSelectElement>('select-department-head')!.value).toBe('101');
    select('select-department-head', '113');
    click('button-save-department');
    expect(api.callsTo('PUT', '/college/departments/2')[0].body).toEqual({ name: 'Information Systems', headStaffID: 113 });
    expect(id('row-department-2')!.textContent).toContain('Dr. Laila Mostafa');
  });

  it('Edit: "No head" sends null; a head refused by the API shows under the field', () => {
    const { click, select, api, text } = render({
      prepare: (fake) => fake.changes.push({ pattern: /^\/college\/lookups\/instructors$/, change: (body) => [...(body as unknown as object[]), { staffID: 110, loginID: 'INS-0012', nameEn: 'Dr. Rania El-Sayed', departmentID: 2, departmentName: 'Information Systems' }] }),
    });
    click('button-edit-department-2');
    select('select-department-head', '110');
    click('button-save-department');
    expect(text('error-headStaffID')).toBe('The head must be an active instructor of this department.');
    select('select-department-head', '');
    click('button-save-department');
    expect(api.callsTo('PUT', '/college/departments/2').at(-1)!.body).toEqual({ name: 'Information Systems', headStaffID: null });
  });

  it('is busy while loading', () => {
    const busy = render({ prepare: (api) => api.pending.push(/^\/college\/departments$/) });
    expect(busy.element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
  });

  it('an error shows Try again', () => {
    const failed = render({ prepare: (api) => api.fail(/^\/college\/departments$/) });
    expect(failed.text('text-departments-error')).toBe('Cannot load the departments. Try again in a moment.');
    failed.api.clear();
    failed.click('button-departments-retry');
    expect(rows(failed.element).length).toBe(4);
  });

  it('403 shows the API message', () => {
    const forbidden = render({ prepare: (api) => api.fail(/^\/college\/departments$/, FORBIDDEN) });
    expect(forbidden.text('text-departments-error')).toBe('College Admins only.');
  });
});
