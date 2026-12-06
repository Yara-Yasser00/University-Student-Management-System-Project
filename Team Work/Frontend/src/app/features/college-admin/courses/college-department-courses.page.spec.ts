import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';

import { collegeState } from '../testing/mock-college-admin-data';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeDepartmentCoursesPage, DEPARTMENT_COURSES_DESCRIPTION, GENERAL_COURSES_DESCRIPTION, INACTIVE_DEPARTMENT_TEXT } from './college-department-courses.page';
import { COURSE_REQUIRED_MESSAGE } from './course-form-dialog';

describe('CollegeDepartmentCoursesPage', () => {
  const render = (department = '2', options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeDepartmentCoursesPage, { params: { department }, ...options });
  const rows = (element: HTMLElement) => [...element.querySelectorAll('[data-testid^="row-course-"]')];
  const idOf = (code: string) => collegeState.courses.find((item) => item.code === code)!.courseID;
  const cells = (element: HTMLElement, code: string) => [...element.querySelector(`[data-testid="row-course-${idOf(code)}"]`)!.querySelectorAll('td')].map((td) => td.textContent?.trim());

  it('a department: heading, eyebrow, description, buttons, columns; the name comes from departments?pageSize=200', () => {
    const { element, id, api, text } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Information Systems courses');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Courses · IS');
    expect(element.querySelector('.page-header')?.textContent).toContain(DEPARTMENT_COURSES_DESCRIPTION);
    expect(id('button-all-departments')!.textContent).toContain('All departments');
    expect(id('button-add-course')!.textContent).toContain('Add course');
    expect([...element.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Code', 'Course', 'Level', 'Credits', 'Type', 'Prerequisite', 'Status', 'Actions']);
    expect(rows(element).length).toBe(12);
    expect(text('text-course-count')).toBe('12 courses');
    expect(api.callsTo('GET', '/college/departments')[0].query).toEqual({ pageSize: '200' });
    expect(api.callsTo('GET', '/college/departments/2/courses')[0].query).toEqual({ pageSize: '200' });
  });

  it('the row cells: shared note, type wording and the prerequisite', () => {
    const { element } = render();
    expect(cells(element, 'CS 315')[1]).toBe('Operating SystemsShared · CS · IS');
    expect(cells(element, 'IS 301')).toEqual(['IS 301', 'Database Systems', 'Junior', '3', 'Lecture + Section', 'IS 215 · File Organization', 'Active', '']);
    expect(cells(element, 'IS 110')[5]).toBe('—');
    const types = new Set(rows(element).map((row) => row.querySelectorAll('td')[4].textContent));
    for (const type of types) expect(['Lecture only', 'Lecture + Section', 'Lecture + Lab']).toContain(type);
  });

  it('General: heading, eyebrow and description; the general=true request', () => {
    const { element, api } = render('GENERAL');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('General courses');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Courses · General');
    expect(element.querySelector('.page-header')?.textContent).toContain(GENERAL_COURSES_DESCRIPTION);
    expect(api.callsTo('GET', '/college/courses')[0].query).toEqual({ general: 'true', pageSize: '200' });
    expect(rows(element).length).toBe(5);
  });

  it('the search and the level are sent to the API; the singular count', () => {
    const { type, select, api, text, options } = render();
    expect(options('select-course-level-filter').map(([, label]) => label)).toEqual(['All levels', 'Freshman', 'Sophomore', 'Junior', 'Senior']);
    type('input-course-search', 'database');
    expect(api.calls.at(-1)!.query).toEqual({ search: 'database', pageSize: '200' });
    expect(text('text-course-count')).toBe('1 course');
    select('select-course-level-filter', 'Senior');
    expect(api.calls.at(-1)!.query).toEqual({ search: 'database', level: 'Senior', pageSize: '200' });
    expect(text('text-course-count')).toBe('0 courses');
  });

  it('an empty result shows the empty state', () => {
    const { type, element } = render();
    type('input-course-search', 'zzz');
    expect(element.textContent).toContain('No courses found');
  });

  it('View opens the record under the scope; All departments goes back', () => {
    const { click, navigated } = render();
    click(`button-view-course-${idOf('IS 301')}`);
    click('button-all-departments');
    expect(navigated).toEqual([`/admin/college/courses/2/${idOf('IS 301')}`, '/admin/college/courses']);
  });

  it('Deactivate asks with the prototype sentence, then Activate', () => {
    const { click, text, element } = render();
    const id = idOf('IS 301');
    click(`button-toggle-course-${id}`);
    expect(text('dialog-confirm')).toContain('Deactivate IS 301?');
    expect(text('dialog-confirm')).toContain('The course stays in student records but cannot be offered in new terms.');
    click('button-confirm');
    expect(cells(element, 'IS 301')[6]).toBe('Inactive');
    click(`button-toggle-course-${id}`);
    expect(text('dialog-confirm')).toContain('The course can be offered again.');
    click('button-confirm');
    expect(cells(element, 'IS 301')[6]).toBe('Active');
  });

  it('ADM-FCAI-013: the API message shows in the notice', () => {
    const { click, text } = render('2', { loginID: 'ADM-FCAI-013' });
    click(`button-toggle-course-${idOf('IS 301')}`);
    click('button-confirm');
    expect(text('dialog-notice')).toContain(PERMISSION_OFF_SENTENCES['college.manageCourses']!);
  });

  it('an unknown department shows "Department not found" with Back to courses', () => {
    const { text, click, navigated, api } = render('99');
    expect(text('panel-department-not-found')).toContain('Department not found');
    expect(api.calls.some((call) => call.path.includes('/courses'))).toBe(false);
    click('button-back-courses');
    expect(navigated).toEqual(['/admin/college/courses']);
  });

  it('a department the API does not know (404) shows "Department not found"', () => {
    const { text } = render('2', { prepare: (api) => api.fail(/^\/college\/departments\/2\/courses$/, { status: 404, code: 'not_found', message: 'Department not found.' }) });
    expect(text('panel-department-not-found')).toContain('Department not found');
  });

  it('is busy while loading', () => {
    const { element } = render('2', { prepare: (api) => api.pending.push(/^\/college\/departments\/2\/courses$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
  });

  it('an error shows Try again', () => {
    const { text, api, click, element } = render('2', { prepare: (fake) => fake.fail(/^\/college\/departments\/2\/courses$/) });
    expect(text('text-courses-error')).toBe('Cannot load the courses. Try again in a moment.');
    api.clear();
    click('button-courses-retry');
    expect(rows(element).length).toBe(12);
  });

  it('403 shows the API message', () => {
    const { text } = render('2', { prepare: (api) => api.fail(/^\/college\/departments$/, FORBIDDEN) });
    expect(text('text-courses-error')).toBe('College Admins only.');
  });

  it('Add from a department: title, eyebrow, fields, defaults and the hint', () => {
    const { click, id, text, options } = render();
    click('button-add-course');
    const modal = id('modal-course')!;
    expect(modal.querySelector('h2, h3')?.textContent).toContain('Add course');
    expect(modal.textContent).toContain('Information Systems');
    expect(id<HTMLInputElement>('input-course-code')!.placeholder).toBe('IS 350');
    expect(id<HTMLInputElement>('input-course-code')!.disabled).toBe(false);
    expect(id<HTMLSelectElement>('select-course-level')!.value).toBe('Freshman');
    expect(id<HTMLSelectElement>('select-course-credits')!.value).toBe('3');
    expect(options('select-course-credits').map(([value]) => value)).toEqual(['1', '2', '3', '4']);
    expect(id<HTMLSelectElement>('select-course-type')!.value).toBe('Section');
    expect(options('select-course-type').map(([, label]) => label)).toEqual(['Lecture + Section', 'Lecture + Lab', 'Lecture only']);
    expect(id<HTMLInputElement>('check-course-department-IS')!.checked).toBe(true);
    expect(id<HTMLInputElement>('check-course-department-CS')!.checked).toBe(false);
    expect(text('text-course-offered-to')).toBe('Offered to: IS');
  });

  it('the hint follows the checkboxes: shared, one, none', () => {
    const { click, text } = render();
    click('button-add-course');
    click('check-course-department-CS');
    expect(text('text-course-offered-to')).toBe('Offered to: CS · IS (shared course)');
    click('check-course-department-CS');
    click('check-course-department-IS');
    expect(text('text-course-offered-to')).toBe('No department selected: this is a general course for all departments.');
  });

  it('Add from General: nothing checked', () => {
    const { click, id, text } = render('GENERAL');
    click('button-add-course');
    expect(id('modal-course')!.textContent).toContain('General Courses');
    expect(collegeState.departments.every((dept) => !id<HTMLInputElement>(`check-course-department-${dept.code}`)!.checked)).toBe(true);
    expect(text('text-course-offered-to')).toBe('No department selected: this is a general course for all departments.');
  });

  it('the Prerequisite select: "—", Active courses as "code · name", the courses lookup', () => {
    const { click, options, api } = render('2', { prepare: () => (collegeState.courses.find((item) => item.code === 'IS 215')!.status = 'Inactive') });
    click('button-add-course');
    expect(api.callsTo('GET', '/college/lookups/courses').length).toBe(1);
    const items = options('select-course-prerequisite');
    expect(items[0]).toEqual(['', '—']);
    expect(items).toContainEqual([String(idOf('IS 301')), 'IS 301 · Database Systems']);
    expect(items.some(([, label]) => label?.startsWith('IS 215'))).toBe(false);
    expect(items.length).toBe(1 + 26);
  });

  it('Edit: never the course itself; keeps the current prerequisite even if Inactive', () => {
    const { click, options, id } = render('2', { prepare: () => (collegeState.courses.find((item) => item.code === 'IS 215')!.status = 'Inactive') });
    click(`button-edit-course-${idOf('IS 301')}`);
    expect(id('modal-course')!.querySelector('h2, h3')?.textContent).toContain('Edit IS 301');
    expect(id<HTMLInputElement>('input-course-code')!.disabled).toBe(true);
    const items = options('select-course-prerequisite');
    expect(items.some(([value]) => value === String(idOf('IS 301')))).toBe(false);
    expect(items).toContainEqual([String(idOf('IS 215')), 'IS 215 · File Organization']);
    expect(id<HTMLSelectElement>('select-course-prerequisite')!.value).toBe(String(idOf('IS 215')));
  });

  describe('F9 (A4, #5): an Inactive department', () => {
    const deactivate = (departmentID: number) => () => {
      collegeState.departments.find((dept) => dept.departmentID === departmentID)!.status = 'Inactive';
    };

    it('its courses page lists its courses but offers no Add course: the Inactive pill and a short sentence instead', () => {
      const { element, id, text } = render('2', { prepare: deactivate(2) });
      expect(id('button-add-course')).toBeNull();
      expect(id('text-department-inactive')!.querySelector('.status-pill')?.textContent).toBe('Inactive');
      expect(text('text-department-inactive')).toContain(INACTIVE_DEPARTMENT_TEXT);
      expect(rows(element).length).toBe(12);
    });

    it('an Active department still offers Add course', () => {
      const { id } = render('2', { prepare: deactivate(3) });
      expect(id('button-add-course')).not.toBeNull();
      expect(id('text-department-inactive')).toBeNull();
    });

    it('Add course: the Inactive department is not in the "Offered to" boxes', () => {
      const { click, id } = render('2', { prepare: deactivate(3) });
      click('button-add-course');
      expect(id('check-course-department-IT')).toBeNull();
      expect(id('check-course-department-CS')).not.toBeNull();
      expect(id('check-course-department-IS')).not.toBeNull();
    });

    it('Edit course: the Inactive department is not offered, and a course already offered to it keeps it in the PUT body', () => {
      const { click, id, type, api } = render('2', { prepare: deactivate(1) });
      const course = idOf('CS 315');
      click(`button-edit-course-${course}`);
      expect(id('check-course-department-CS')).toBeNull();
      expect(id<HTMLInputElement>('check-course-department-IS')!.checked).toBe(true);
      type('input-course-name', 'Operating Systems II');
      click('button-save-course');
      expect((api.callsTo('PUT', `/college/courses/${course}`)[0].body as { departmentIDs: number[] }).departmentIDs).toEqual([1, 2]);
    });
  });

  it('Edit a shared course: both departments checked; PUT sends the body and the list reloads', () => {
    const { click, id, type, select, api, element } = render();
    const course = idOf('CS 315');
    click(`button-edit-course-${course}`);
    expect(id<HTMLInputElement>('check-course-department-CS')!.checked).toBe(true);
    expect(id<HTMLInputElement>('check-course-department-IS')!.checked).toBe(true);
    type('input-course-name', 'Operating Systems II');
    select('select-course-prerequisite', '');
    click('button-save-course');
    expect(api.callsTo('PUT', `/college/courses/${course}`)[0].body).toEqual({
      code: 'CS 315', name: 'Operating Systems II', level: 'Junior', creditHours: 3, activityType: 'Lab', prerequisiteCourseID: null, departmentIDs: [1, 2],
    });
    expect(id('modal-course')).toBeNull();
    expect(cells(element, 'CS 315')[1]).toContain('Operating Systems II');
  });

  it('Add: the required check, then POST with the body; the list reloads', () => {
    const { click, type, select, text, api, id, element } = render();
    click('button-add-course');
    click('button-save-course');
    expect(text('text-course-error')).toBe(COURSE_REQUIRED_MESSAGE);
    expect(api.callsTo('POST', '/college/courses').length).toBe(0);
    type('input-course-code', 'IS 350');
    type('input-course-name', 'Cloud Systems');
    select('select-course-level', 'Junior');
    select('select-course-credits', '2');
    select('select-course-type', 'None');
    select('select-course-prerequisite', String(idOf('IS 301')));
    click('button-save-course');
    expect(api.callsTo('POST', '/college/courses')[0].body).toEqual({
      code: 'IS 350', name: 'Cloud Systems', level: 'Junior', creditHours: 2, activityType: 'None', prerequisiteCourseID: idOf('IS 301'), departmentIDs: [2],
    });
    expect(id('modal-course')).toBeNull();
    expect(rows(element).length).toBe(13);
  });

  it('Add: fieldErrors for code and departmentIDs show under their fields', () => {
    const { click, type, select, text } = render();
    click('button-add-course');
    type('input-course-code', 'IS 301');
    type('input-course-name', 'Copy');
    select('select-course-level', 'Senior');
    click('check-course-department-IS');
    click('button-save-course');
    expect(text('error-code')).toBe('The course code IS 301 is already used in this college.');
    expect(text('error-departmentIDs')).toBe('A Junior or Senior course must be offered to at least one department.');
  });

  it('F5.5: creditHours, name, level and activityType show under their fields; another key shows in the notice', () => {
    const fieldErrors = {
      creditHours: 'Credit hours must be from 1 to 4.', name: 'Name error.', level: 'Level error.', activityType: 'Type error.', departmentIDs: 'Choose departments of this college.', other: 'Other error.',
    };
    const { click, type, text } = render('2', { prepare: (api) => api.fail(/^\/college\/courses$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors }) });
    click('button-add-course');
    type('input-course-code', 'IS 360');
    type('input-course-name', 'New');
    click('button-save-course');
    expect(['creditHours', 'name', 'level', 'activityType', 'departmentIDs'].map((key) => text(`error-${key}`))).toEqual(['Credit hours must be from 1 to 4.', 'Name error.', 'Level error.', 'Type error.', 'Choose departments of this college.']);
    expect(text('text-course-error')).toBe('Other error.');
  });

  it('Edit: a prerequisite refused by the API shows under the field', () => {
    const { click, text } = render('2', { prepare: (api) => api.fail(/^\/college\/courses\/\d+$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { prerequisiteCourseID: 'A course cannot be its own prerequisite.' } }) });
    click(`button-edit-course-${idOf('IS 301')}`);
    click('button-save-course');
    expect(text('error-prerequisiteCourseID')).toBe('A course cannot be its own prerequisite.');
  });

  it('Add: 403 permission_disabled shows in the pop-up; the button stays enabled', () => {
    const { click, type, text, id } = render('2', { loginID: 'ADM-FCAI-013' });
    expect(id<HTMLButtonElement>('button-add-course')!.disabled).toBe(false);
    click('button-add-course');
    type('input-course-code', 'IS 350');
    type('input-course-name', 'Cloud Systems');
    click('button-save-course');
    expect(text('text-course-error')).toBe(PERMISSION_OFF_SENTENCES['college.manageCourses']!);
  });

  describe('F10.2 I: API refusals stay visible', () => {
    const TERM_LOCKED = { status: 409, code: 'term_locked', message: 'The term is locked. Courses cannot change now.' };

    it('Add: a 409 term_locked shows its message in the pop-up, keeps it open and adds no row', () => {
      const { click, type, text, id, element } = render('2', { prepare: (api) => api.fail(/^\/college\/courses$/, TERM_LOCKED) });
      const before = rows(element).length;
      click('button-add-course');
      type('input-course-code', 'IS 360');
      type('input-course-name', 'Cloud Systems');
      click('button-save-course');
      expect(text('text-course-error')).toBe(TERM_LOCKED.message);
      expect(id('modal-course')).not.toBeNull();
      expect(rows(element).length).toBe(before);
    });

    it('Edit: a 409 term_locked shows its message in the pop-up and keeps it open', () => {
      const { click, text, id } = render('2', { prepare: (api) => api.fail(/^\/college\/courses\/\d+$/, TERM_LOCKED) });
      click(`button-edit-course-${idOf('IS 301')}`);
      click('button-save-course');
      expect(text('text-course-error')).toBe(TERM_LOCKED.message);
      expect(id('modal-course')).not.toBeNull();
    });

    it('a 409 with fieldErrors.code shows under the Code input; an unknown key shows in the pop-up', () => {
      const { click, type, text } = render('2', { prepare: (api) => api.fail(/^\/college\/courses$/, { status: 409, code: 'course_code_taken', message: 'Check the highlighted fields.', fieldErrors: { code: 'The course code is already used.', term: 'The term is locked.' } }) });
      click('button-add-course');
      type('input-course-code', 'IS 360');
      type('input-course-name', 'Cloud Systems');
      click('button-save-course');
      expect(text('error-code')).toBe('The course code is already used.');
      expect(text('text-course-error')).toBe('The term is locked.');
    });

    it('a 409 on the status switch shows its message in the notice and keeps the status', () => {
      const { click, text, api, element } = render('2', { prepare: (fake) => fake.fail(/^\/college\/courses\/\d+\/(activate|deactivate)$/, TERM_LOCKED) });
      click(`button-toggle-course-${idOf('IS 301')}`);
      click('button-confirm');
      expect(api.calls.some((call) => call.method === 'POST')).toBe(true);
      expect(text('dialog-notice')).toContain(TERM_LOCKED.message);
      expect(cells(element, 'IS 301')[6]).toBe('Active');
    });
  });
});
