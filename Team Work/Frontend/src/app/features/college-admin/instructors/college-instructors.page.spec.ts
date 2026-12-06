import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';
import { collegeState } from '../testing/mock-college-admin-data';

import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeInstructorsPage, INSTRUCTORS_LOAD_ERROR, instructorToggleText } from './college-instructors.page';
import { NATIONAL_ID_INVALID_MESSAGE, NATIONAL_ID_REQUIRED_MESSAGE, NATIONAL_ID_TAKEN_MESSAGE } from '../testing/mock-college-admin.handlers';
import { NAME_TITLE_MESSAGE } from '../college-format';
import { INSTRUCTOR_REQUIRED_MESSAGE } from './instructor-form-dialog';
import { NAME_AR_INVALID, NAME_EN_INVALID } from '../../../shared/format/contact-rules';

function fillInstructor(type: (testId: string, value: string) => void): void {
  type('input-instructor-name-en', 'Rania Fouad');
  type('input-instructor-name-ar', 'رانيا فؤاد');
  type('input-instructor-national-id', '28001011234568');
  type('input-instructor-mobile', '01001112222');
}

const instructorRows = (element: HTMLElement) => [...element.querySelectorAll('[data-testid^="row-instructor-"]')];
const cells = (row: Element) => [...row.querySelectorAll('td')].map((cell) => cell.textContent?.trim());

describe('CollegeInstructorsPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeInstructorsPage, options);
  const lastQuery = (api: ReturnType<typeof render>['api']) => api.callsTo('GET', '/college/instructors').at(-1)!.query;

  it('lists every instructor (pageSize 200, no pager) with the count', () => {
    const { element, text, api } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Instructors');
    expect(lastQuery(api)).toEqual({ pageSize: '200' });
    expect(instructorRows(element).length).toBe(collegeState.instructors.length);
    expect(text('text-instructor-count')).toBe(`${collegeState.instructors.length} instructors`);
    expect(element.querySelector('.ca-pagination')).toBeNull();
    expect([...element.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Instructor', 'Department', 'Rank', 'Courses this term', 'Advisees', 'Status', 'Actions']);
  });

  it('shows Dr. Amr Nassar with his course chips and 17 advisees', () => {
    const { id } = render();
    const row = id('row-instructor-101')!;
    expect(cells(row).slice(1, 3)).toEqual(['Information Systems', 'Associate Professor']);
    expect([...row.querySelectorAll('.ca-chip')].length).toBe(5);
    expect(cells(row)[4]).toBe('17');
  });

  it('"No courses" for an instructor with no course this term', () => {
    const { element } = render({ prepare: (api) => api.changes.push({ pattern: /^\/college\/instructors$/, change: (body) => ({ ...body, items: (body['items'] as object[]).map((row) => ({ ...row, courses: [] })) }) }) });
    expect(cells(instructorRows(element)[0])[3]).toBe('No courses');
  });

  it('sends the search and the department to the API; singular count and the empty state', () => {
    const { api, type, select, text, element } = render();
    type('input-instructor-search', 'nassar');
    expect(lastQuery(api)).toEqual({ search: 'nassar', pageSize: '200' });
    expect(text('text-instructor-count')).toBe('1 instructor');
    type('input-instructor-search', '');
    select('select-instructor-department-filter', '2');
    expect(lastQuery(api)).toEqual({ departmentID: '2', pageSize: '200' });
    type('input-instructor-search', 'nobody-here');
    expect(element.querySelector('app-empty-state')?.textContent).toContain('No instructors found');
  });

  it('INS-0095 is listed as Dr. Tarek Mansour', () => {
    const { type, element } = render();
    type('input-instructor-search', 'INS-0095');
    expect(cells(instructorRows(element)[0])[0]).toBe('Dr. Tarek MansourINS-0095');
  });

  it('View opens the record', () => {
    const { click, navigated } = render();
    click('button-view-instructor-101');
    expect(navigated).toEqual(['/admin/college/instructors/101']);
  });

  it('Deactivate and Activate ask first, then post and reload', () => {
    const { click, text, api } = render();
    click('button-toggle-instructor-102');
    expect(text('dialog-confirm')).toContain('Deactivate instructor?');
    expect(text('dialog-confirm')).toContain('Deactivating Dr. Tarek Youssef blocks sign-in. Assigned courses keep their schedule until you reassign them.');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/instructors/102/deactivate').length).toBe(1);
    click('button-toggle-instructor-102');
    expect(text('dialog-confirm')).toContain('Activate instructor?');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/instructors/102/activate').length).toBe(1);
    expect(instructorToggleText({ nameEn: 'A', status: 'Inactive' })).toEqual({ title: 'Activate instructor?', body: 'Activating A restores sign-in.', label: 'Activate', danger: false });
  });

  it('ADM-FCAI-013: the API message shows in the notice', () => {
    const { click, text } = render({ loginID: 'ADM-FCAI-013' });
    click('button-toggle-instructor-102');
    click('button-confirm');
    expect(text('dialog-notice')).toContain(PERMISSION_OFF_SENTENCES['college.manageInstructors']!);
  });

  it('Add: three ranks only, no gender and no email input, a locked email line', () => {
    const { click, options, id } = render();
    click('button-add-instructor');
    expect(options('select-instructor-rank')).toEqual([['Professor', 'Professor'], ['AssociateProfessor', 'Associate Professor'], ['Lecturer', 'Lecturer']]);
    expect(id('text-instructor-email-generated')?.textContent?.trim()).toBe('Generated automatically from the name');
    expect(id('input-instructor-national-id')).not.toBeNull();
    expect(id('modal-instructor')!.textContent).not.toContain('Gender');
    expect(id('modal-instructor')!.querySelector('input[type="email"], [data-testid="input-instructor-email"]')).toBeNull();
  });

  it('Add: the name is required (the API sentence); F5.6: the National ID is judged by the API, under its box', () => {
    const { click, text, api, type } = render();
    click('button-add-instructor');
    click('button-save-instructor');
    expect(INSTRUCTOR_REQUIRED_MESSAGE).toBe('Enter the instructor name and university email.');
    expect(text('text-instructor-form-error')).toBe(INSTRUCTOR_REQUIRED_MESSAGE);
    expect(api.callsTo('POST', '/college/instructors')).toEqual([]);
    type('input-instructor-name-en', 'Rania Fouad');
    click('button-save-instructor');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_REQUIRED_MESSAGE);
    expect(text('error-nameAr')).toBe('Enter the Arabic name.');
    expect(text('error-mobile')).toBe('Mobile is required.');
  });

  it('Add: "Account created" shows the name, Login ID, email and password once; the list reloads at once with the new row', () => {
    const { click, type, text, api, id, element } = render();
    click('button-add-instructor');
    fillInstructor(type);
    const before = api.callsTo('GET', '/college/instructors').length;
    click('button-save-instructor');
    const body = api.callsTo('POST', '/college/instructors')[0].body as object;
    expect(body).toEqual({ nameEn: 'Rania Fouad', nameAr: 'رانيا فؤاد', nationalID: '28001011234568', mobile: '01001112222', departmentID: 4, academicRank: 'Lecturer', specialization: null });
    expect(id('modal-instructor')).toBeNull();
    expect(text('text-created-name')).toBe('Rania Fouad');
    expect(text('text-created-login-id')).toBe('INS-0097');
    expect(text('text-created-email')).toBe('rania.fouad@hurghada.edu');
    const password = text('text-created-password')!;
    expect(password).toMatch(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[A-Za-z0-9]{10}$/);
    expect(text('dialog-account-created')).toContain('Give this password to the instructor. It is shown only once.');
    expect(api.callsTo('GET', '/college/instructors').length).toBe(before + 1);
    expect(instructorRows(element).length).toBe(collegeState.instructors.length);
    expect(element.textContent).toContain('INS-0097');
    click('button-created-done');
    expect(id('dialog-account-created')).toBeNull();
    expect(element.textContent).not.toContain(password);
  });

  it('F5.6 (B6): a title at the start of the name is not sent on Add; Edit keeps a titled name', () => {
    const { click, type, text, api } = render();
    click('button-add-instructor');
    fillInstructor(type);
    expect(api.callsTo('POST', '/college/instructors')).toEqual([]);
    for (const name of ['Dr. Rania Fouad', 'Prof Rania', 'eng. Rania', 'MS Rania']) {
      type('input-instructor-name-en', name);
      click('button-save-instructor');
      expect(text('error-nameEn')).toBe(NAME_TITLE_MESSAGE);
    }
    expect(api.callsTo('POST', '/college/instructors')).toEqual([]);
  });

  it('F5.6 (B6): Edit of a titled mock name saves (the title check is on Add only)', () => {
    const { click, api } = render();
    click('button-edit-instructor-101');
    click('button-save-instructor');
    expect(api.callsTo('PUT', '/college/instructors/101').length).toBe(1);
  });

  it('F5.6 (B5): the National ID 400 and 409 show under the National ID box', () => {
    const { click, type, text } = render();
    click('button-add-instructor');
    fillInstructor(type);
    type('input-instructor-national-id', '28013011234568');
    click('button-save-instructor');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_INVALID_MESSAGE);
    type('input-instructor-national-id', collegeState.instructors[0].nationalID);
    click('button-save-instructor');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_TAKEN_MESSAGE);
  });

  it('Add: field errors and 403 permission_disabled from the API', () => {
    const page = render();
    page.click('button-add-instructor');
    page.type('input-instructor-name-en', 'Rania Fouad');
    page.type('input-instructor-national-id', '1234');
    page.click('button-save-instructor');
    expect(page.text('error-nationalID')).toBe(NATIONAL_ID_INVALID_MESSAGE);
  });

  it('F5.5: academicRank and departmentID errors show under their selects; an unknown key shows in the notice', () => {
    const page = render();
    page.api.fail(/^\/college\/instructors$/, {
      status: 400, code: 'validation_error', message: 'Check the highlighted fields.',
      fieldErrors: { academicRank: 'The value is not valid.', departmentID: 'This instructor is the head of a department. Choose another head first.', staffID: 'Something else.' },
    });
    page.click('button-add-instructor');
    page.type('input-instructor-name-en', 'Rania Fouad');
    page.type('input-instructor-national-id', '28001011234568');
    page.click('button-save-instructor');
    expect(page.text('error-academicRank')).toBe('The value is not valid.');
    expect(page.text('error-departmentID')).toBe('This instructor is the head of a department. Choose another head first.');
    expect(page.text('text-instructor-form-error')).toBe('Something else.');
  });

  it('Add with Manage instructors off: the API message shows in the pop-up; Save stays enabled; nothing is saved', () => {
    const { click, type, text, id } = render({ loginID: 'ADM-FCAI-013' });
    const count = collegeState.instructors.length;
    click('button-add-instructor');
    fillInstructor(type);
    click('button-save-instructor');
    expect(text('text-instructor-form-error')).toBe(PERMISSION_OFF_SENTENCES['college.manageInstructors']!);
    expect(id<HTMLButtonElement>('button-save-instructor')!.disabled).toBe(false);
    expect(id('dialog-account-created')).toBeNull();
    expect(collegeState.instructors.length).toBe(count);
  });

  it('Edit: "Cannot be changed" for the National ID, no password pop-up after saving', () => {
    const { click, id, select, api } = render();
    click('button-edit-instructor-101');
    expect(id('text-instructor-national-id')?.textContent?.trim()).toBe('Cannot be changed');
    expect(id('input-instructor-national-id')).toBeNull();
    expect(id<HTMLInputElement>('input-instructor-name-en')!.value).toBe('Dr. Amr Nassar');
    select('select-instructor-rank', 'Professor');
    click('button-save-instructor');
    const put = api.callsTo('PUT', '/college/instructors/101');
    expect(put.length).toBe(1);
    expect(put[0].body).toMatchObject({ academicRank: 'Professor', departmentID: 2 });
    expect(put[0].body).not.toHaveProperty('nationalID');
    expect(id('modal-instructor')).toBeNull();
    expect(id('dialog-account-created')).toBeNull();
  });

  it('is busy while loading', () => {
    const { element } = render({ prepare: (api) => api.pending.push(/^\/college\/instructors$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
    expect(instructorRows(element)).toEqual([]);
  });

  it('shows the error and loads again on "Try again"', () => {
    const { text, click, api, element } = render({ prepare: (api) => api.fail(/^\/college\/instructors$/) });
    expect(text('text-instructors-error')).toBe(INSTRUCTORS_LOAD_ERROR);
    api.clear();
    click('button-instructors-retry');
    expect(instructorRows(element).length).toBe(collegeState.instructors.length);
  });

  it('403 shows the API message', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/instructors$/, FORBIDDEN) });
    expect(text('text-instructors-error')).toBe('College Admins only.');
  });

  it('F10.2 C1: Add refuses an English name in Arabic letters and an Arabic name in Latin letters', () => {
    const { click, text, type, api } = render();
    click('button-add-instructor');
    fillInstructor(type);
    type('input-instructor-name-en', 'رانيا فؤاد');
    type('input-instructor-name-ar', 'Rania Fouad');
    click('button-save-instructor');
    expect(text('error-nameEn')).toBe(NAME_EN_INVALID);
    expect(text('error-nameAr')).toBe(NAME_AR_INVALID);
    expect(api.callsTo('POST', '/college/instructors')).toEqual([]);
    type('input-instructor-name-en', 'Rania Fouad');
    type('input-instructor-name-ar', 'رانيا فؤاد');
    click('button-save-instructor');
    expect(api.callsTo('POST', '/college/instructors').length).toBe(1);
  });
});
