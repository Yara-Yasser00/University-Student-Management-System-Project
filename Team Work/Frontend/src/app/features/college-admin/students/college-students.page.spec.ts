import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';
import { TestBed } from '@angular/core/testing';
import { collegeState } from '../testing/mock-college-admin-data';

import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeStudentsPage, STUDENTS_LOAD_ERROR, studentToggleText } from './college-students.page';
import { NATIONAL_ID_INVALID_MESSAGE, NATIONAL_ID_REQUIRED_MESSAGE } from '../testing/mock-college-admin.handlers';
import { NAME_TITLE_MESSAGE } from '../college-format';
import { DEPARTMENT_MESSAGE, GENERAL_DIVISION_DEPARTMENT_MESSAGE, PREVIOUS_SCORE_MIN_MESSAGE, PREVIOUS_SCORE_RANGE_MESSAGE, STUDENT_REQUIRED_MESSAGE } from './student-form-dialog';
import { CITY_INVALID, MOBILE_INVALID, NAME_AR_INVALID, NAME_EN_INVALID } from '../../../shared/format/contact-rules';

function fillStudent(type: (testId: string, value: string) => void): void {
  type('input-student-name-en', 'Nour Hany Saad');
  type('input-student-national-id', '30501011234577');
  type('input-student-name-ar', 'نور هاني سعد');
  type('input-student-mobile', '01000000000');
  for (const [key, value] of [['guardianName', 'Hany Saad'], ['guardianMobile', '01110000000'], ['city', 'Hurghada'], ['certificateType', 'General Secondary Education Certificate'], ['schoolName', 'Hurghada School'], ['graduationYear', '2025'], ['previousScore', '91.5']]) type(`input-student-${key}`, value);
}

const studentRows = (element: HTMLElement) => [...element.querySelectorAll('[data-testid^="row-student-"]')];
const MARIAM = () => collegeState.students.find((item) => item.studentID === 1)!.loginID;
const cells = (row: Element) => [...row.querySelectorAll('td')].map((cell) => cell.textContent?.trim());

describe('CollegeStudentsPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeStudentsPage, options);
  const lastQuery = (api: ReturnType<typeof render>['api']) => api.callsTo('GET', '/college/students').at(-1)!.query;

  it('shows the heading and the first 10 students with the count', () => {
    const { element, text } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Students');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Faculty of Computers & Artificial Intelligence · 2026/2027 · First Term');
    expect(studentRows(element).length).toBe(10);
    expect(text('text-student-count')).toBe(`${collegeState.students.length} students`);
    expect([...element.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Student', 'Department', 'Level', 'Academic Advisor', 'GPA', 'Credits', 'Status', 'Actions']);
  });

  it('pages through the list: 10 rows a page, page 2 asks the API', () => {
    const { element, api, fixture } = render();
    expect(lastQuery(api)).toMatchObject({ page: '1', pageSize: '10' });
    const pageButtons = [...element.querySelectorAll<HTMLButtonElement>('.ca-pagination .ca-page')];
    expect(pageButtons.map((button) => button.textContent)).toEqual(['1', '2', '3', '4']);
    pageButtons[1].click();
    fixture.detectChanges();
    expect(lastQuery(api)).toMatchObject({ page: '2', pageSize: '10' });
    expect(studentRows(element).length).toBe(10);
  });

  it('sends the search and every filter to the API from page 1; General Division sends general=true', () => {
    const { api, type, select, element } = render();
    type('input-student-search', 'mariam');
    expect(lastQuery(api)).toMatchObject({ search: 'mariam', page: '1' });
    type('input-student-search', '');
    select('select-student-level-filter', 'Senior');
    expect(lastQuery(api)).toMatchObject({ level: 'Senior' });
    select('select-student-level-filter', '');
    select('select-student-department-filter', '2');
    expect(lastQuery(api)).toEqual({ departmentID: '2', page: '1', pageSize: '10' });
    select('select-student-department-filter', 'general');
    expect(lastQuery(api)).toEqual({ general: 'true', page: '1', pageSize: '10' });
    expect(studentRows(element).every((row) => cells(row)[1] === 'General Division')).toBe(true);
    select('select-student-department-filter', '');
    select('select-student-status-filter', 'Inactive');
    expect(lastQuery(api)).toEqual({ status: 'Inactive', page: '1', pageSize: '10' });
  });

  it('shows the General Division, a null GPA as "—" and a null advisor as "—"', () => {
    const { element, type } = render({
      prepare: (api) => api.changes.push({ pattern: /^\/college\/students$/, change: (body) => ({ ...body, items: (body['items'] as object[]).map((row) => ({ ...row, advisorStaffID: null, advisorName: null })) }) }),
    });
    type('input-student-search', 'ST-2023-1352');
    expect(cells(studentRows(element)[0]).slice(0, 6)).toEqual(['Marwan Tamer BadrST-2023-1352', 'General Division', 'Freshman', '—', '—', '0']);
  });

  it('singular and plural count', () => {
    const { text, type } = render();
    type('input-student-search', 'ST-2023-1352');
    expect(text('text-student-count')).toBe('1 student');
    type('input-student-search', 'nobody-here');
    expect(text('text-student-count')).toBe('0 students');
  });

  it('shows the empty state when nothing matches', () => {
    const { element, type } = render();
    type('input-student-search', 'nobody-here');
    expect(element.querySelector('app-empty-state')?.textContent).toContain('No students found');
    expect(element.querySelector('app-empty-state')?.textContent).toContain('Try another search or filter.');
  });

  it('View opens the record', () => {
    const page = render();
    const { click, navigated } = page;
    page.type('input-student-search', MARIAM());
    click('button-view-student-1');
    expect(navigated).toEqual(['/admin/college/students/1']);
  });

  it('Deactivate asks first, then posts and reloads; Activate the same', () => {
    const page = render();
    const { click, text, api, fixture } = page;
    page.type('input-student-search', MARIAM());
    const row = collegeState.students.find((item) => item.studentID === 1)!;
    click('button-toggle-student-1');
    expect(text('dialog-confirm')).toContain('Deactivate student?');
    expect(text('dialog-confirm')).toContain(`Deactivating ${row.nameEn} (${row.loginID}) blocks sign-in and registration until the record is activated again.`);
    click('button-confirm');
    expect(api.callsTo('POST', '/college/students/1/deactivate').length).toBe(1);
    expect(row.status).toBe('Inactive');
    fixture.detectChanges();
    click('button-toggle-student-1');
    expect(text('dialog-confirm')).toContain('Activate student?');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/students/1/activate').length).toBe(1);
    expect(row.status).toBe('Active');
    expect(studentToggleText({ nameEn: 'A', loginID: 'B', status: 'Inactive' })).toEqual({ title: 'Activate student?', body: 'Activating A (B) restores sign-in and registration.', label: 'Activate', danger: false });
  });

  it('ADM-FCAI-013: the buttons stay active and the API message shows in the notice', () => {
    const page = render({ loginID: 'ADM-FCAI-013' });
    const { click, text, id } = page;
    page.type('input-student-search', MARIAM());
    expect(id<HTMLButtonElement>('button-add-student')!.disabled).toBe(false);
    click('button-toggle-student-1');
    click('button-confirm');
    expect(text('dialog-notice')).toContain(PERMISSION_OFF_SENTENCES['college.manageStudents']!);
  });

  it('Add: no gender and no email input; a locked email line; National ID input', () => {
    const { click, id, element } = render();
    click('button-add-student');
    expect(element.querySelector('[data-testid="modal-student"]')).not.toBeNull();
    expect(id('text-student-email-generated')?.textContent?.trim()).toBe('Generated automatically from the name');
    expect(id('input-student-national-id')).not.toBeNull();
    const modal = id('modal-student')!;
    expect(modal.querySelector('input[type="email"], [data-testid*="email"] input, [data-testid="input-student-email"]')).toBeNull();
    expect(modal.textContent).not.toContain('Gender');
    expect([...modal.querySelectorAll('app-field label, .form-label')].map((label) => label.textContent?.trim())).not.toContain('Gender');
  });

  it('Add: the eight Guardian and school fields', () => {
    const { click, id } = render();
    click('button-add-student');
    for (const key of ['guardianName', 'guardianOccupation', 'guardianMobile', 'city', 'certificateType', 'schoolName', 'graduationYear', 'previousScore']) expect(id(`input-student-${key}`)).not.toBeNull();
    expect(id('modal-student')!.textContent).toContain('Guardian and school');
  });

  it('Add: the name is required (the API sentence); nothing is sent. F5.6: the National ID is judged by the API, under its box', () => {
    const { click, text, api, type } = render();
    click('button-add-student');
    click('button-save-student');
    expect(STUDENT_REQUIRED_MESSAGE).toBe('Enter the student name and university email.');
    expect(text('text-student-form-error')).toBe(STUDENT_REQUIRED_MESSAGE);
    expect(api.callsTo('POST', '/college/students')).toEqual([]);
    type('input-student-name-en', 'Nour Hany Saad');
    click('button-save-student');
    expect(api.callsTo('POST', '/college/students').length).toBe(1);
    expect(text('error-nationalID')).toBe(NATIONAL_ID_REQUIRED_MESSAGE);
  });

  it('Add: a Junior with no department shows the department message', () => {
    const { click, text, select, type, api } = render();
    click('button-add-student');
    select('select-student-level', 'Junior');
    expect(text('text-student-form-error')).toBe(DEPARTMENT_MESSAGE);
    type('input-student-name-en', 'Nour Hany Saad');
    type('input-student-national-id', '30501011234577');
    click('button-save-student');
    expect(text('text-student-form-error')).toBe(DEPARTMENT_MESSAGE);
    expect(api.callsTo('POST', '/college/students')).toEqual([]);
    select('select-student-department', '1');
    expect(text('text-student-form-error')).toBeNull();
  });

  it('Add: the API field errors show under the fields', () => {
    const { click, text, type } = render();
    click('button-add-student');
    type('input-student-name-en', 'Nour Hany Saad');
    type('input-student-national-id', '1234');
    click('button-save-student');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_INVALID_MESSAGE);
    expect(text('error-guardianName')).toBe('Guardian name is required.');
    expect(text('error-graduationYear')).toBe('Graduation year is required.');
  });

  it('Add: "Account created" shows the name, Login ID, email and the password once; the list reloads at once; Done clears it', () => {
    const { click, text, type, api, id, element } = render();
    click('button-add-student');
    type('input-student-name-en', 'Nour Hany Saad');
    type('input-student-national-id', '30501011234577');
    type('input-student-name-ar', 'نور هاني سعد');
    type('input-student-mobile', '01000000000');
    for (const [key, value] of [['guardianName', 'Hany Saad'], ['guardianMobile', '01110000000'], ['city', 'Hurghada'], ['certificateType', 'General Secondary Education Certificate'], ['schoolName', 'Hurghada School'], ['graduationYear', '2025'], ['previousScore', '91.5']]) type(`input-student-${key}`, value);
    const before = api.callsTo('GET', '/college/students').length;
    click('button-save-student');
    const posted = api.callsTo('POST', '/college/students');
    expect(posted.length).toBe(1);
    expect(posted[0].body).toMatchObject({ nameEn: 'Nour Hany Saad', nationalID: '30501011234577', level: 'Freshman', departmentID: null, graduationYear: 2025, previousScore: 91.5, guardianOccupation: null });
    expect(Object.keys(posted[0].body as object).sort()).toEqual([
      'advisorStaffID', 'certificateType', 'city', 'departmentID', 'graduationYear', 'guardianMobile', 'guardianName', 'guardianOccupation', 'level', 'mobile', 'nameAr', 'nameEn', 'nationalID', 'previousScore', 'schoolName',
    ]);
    expect(id('modal-student')).toBeNull();
    const dialog = id('dialog-account-created')!;
    expect([...dialog.querySelectorAll('[data-testid^="text-created-"]')].map((node) => node.getAttribute('data-testid'))).toEqual(['text-created-name', 'text-created-login-id', 'text-created-email', 'text-created-password']);
    expect([...dialog.querySelectorAll('.detail-item span')].map((node) => node.textContent)).toEqual(['Login ID', 'University email', 'Temporary password']);
    const year = new Date().getFullYear();
    expect(text('text-created-name')).toBe('Nour Hany Saad');
    expect(text('text-created-login-id')).toBe(`ST-${year}-0114`);
    expect(text('text-created-email')).toBe('nour.saad@hurghada.edu');
    const password = text('text-created-password')!;
    expect(password).toMatch(/^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[A-Za-z0-9]{10}$/);
    expect(text('dialog-account-created')).toContain('Give this password to the student. It is shown only once.');
    expect(api.callsTo('GET', '/college/students').length).toBe(before + 1);
    click('button-created-done');
    expect(id('dialog-account-created')).toBeNull();
    expect(element.textContent).not.toContain(password);
    expect(api.callsTo('GET', '/college/students').length).toBe(before + 1);
    type('input-student-search', `ST-${year}-0114`);
    expect(studentRows(element).map((row) => cells(row)[0])).toEqual([`Nour Hany Saad${'ST-' + year + '-0114'}`]);
  });

  it('F5.6 (B4): the Add pop-up keeps the fixed email line; the Account created email is the one of the 201 answer', () => {
    const { click, text, type, api } = render({
      prepare: (fake) => fake.changes.push({ pattern: /^\/college\/students$/, change: (body) => ('temporaryPassword' in body ? { ...body, email: 'nour.saad7@hurghada.edu' } : body) }),
    });
    click('button-add-student');
    expect(text('text-student-email-generated')).toBe('Generated automatically from the name');
    fillStudent(type);
    click('button-save-student');
    expect(api.callsTo('POST', '/college/students').length).toBe(1);
    expect(text('text-created-email')).toBe('nour.saad7@hurghada.edu');
  });

  it('F5.6 (B6): a name that starts with a title is not sent on Add; the sentence shows under the Name field', () => {
    const { click, text, type, api } = render();
    click('button-add-student');
    fillStudent(type);
    for (const name of ['Dr. Nour Saad', 'dr Nour Saad', 'PROF Nour', 'Eng.Nour Saad', 'Mr Nour', 'Mrs. Nour', 'ms nour']) {
      type('input-student-name-en', name);
      click('button-save-student');
      expect(text('error-nameEn')).toBe(NAME_TITLE_MESSAGE);
    }
    expect(api.callsTo('POST', '/college/students')).toEqual([]);
    type('input-student-name-en', 'Drew Carter');
    expect(text('error-nameEn')).toBeNull();
    click('button-save-student');
    expect(api.callsTo('POST', '/college/students').length).toBe(1);
  });

  it('F5.6 (point 8): each API sentence shows under its own field of the Add pop-up', () => {
    const { click, text, type } = render();
    click('button-add-student');
    type('input-student-name-en', 'Nour Hany Saad');
    type('input-student-national-id', '30501011234577');
    type('input-student-graduationYear', '1940');
    type('input-student-previousScore', '80.555');
    click('button-save-student');
    expect(text('error-nameAr')).toBe('Enter the Arabic name.');
    expect(text('error-mobile')).toBe('Mobile is required.');
    for (const [key, message] of [['guardianName', 'Guardian name is required.'], ['guardianMobile', 'Guardian mobile is required.'], ['city', 'City is required.'], ['certificateType', 'Certificate type is required.'], ['schoolName', 'School name is required.']]) expect(text(`error-${key}`)).toBe(message);
    expect(text('error-graduationYear')).toBe('Enter a valid graduation year.');
    expect(text('error-previousScore')).toBe('The score is a percentage from 0 to 100 with at most two decimals.');
    expect(text('text-student-form-error')).toBeNull();
  });

  it('F5.6 (B5): the National ID 400 and 409 show under the National ID box', () => {
    const { click, text, type } = render();
    click('button-add-student');
    fillStudent(type);
    type('input-student-national-id', '30513011234577');
    click('button-save-student');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_INVALID_MESSAGE);
    type('input-student-national-id', collegeState.students[0].nationalID);
    click('button-save-student');
    expect(text('error-nationalID')).toBe('This National ID is already registered.');
    expect(text('text-student-form-error')).toBeNull();
  });

  it('Add: 403 permission_disabled shows the API message in the pop-up; Save stays enabled; nothing is saved', () => {
    const { click, text, type, id } = render({ loginID: 'ADM-FCAI-013' });
    const count = collegeState.students.length;
    click('button-add-student');
    fillStudent(type);
    click('button-save-student');
    expect(text('text-student-form-error')).toBe(PERMISSION_OFF_SENTENCES['college.manageStudents']!);
    expect(id<HTMLButtonElement>('button-save-student')!.disabled).toBe(false);
    expect(id('dialog-account-created')).toBeNull();
    expect(collegeState.students.length).toBe(count);
  });

  it('F5.6 (point 8): the Edit pop-up shows each API sentence under its own field; a titled name is not refused on Edit', () => {
    const page = render();
    const { click, type, text, api } = page;
    page.type('input-student-search', MARIAM());
    click('button-edit-student-1');
    for (const key of ['name-ar', 'mobile']) type(`input-student-${key}`, '');
    for (const key of ['guardianName', 'guardianMobile', 'city', 'certificateType', 'schoolName', 'graduationYear', 'previousScore']) type(`input-student-${key}`, '');
    type('input-student-name-en', 'Dr. Mariam Hassan');
    click('button-save-student');
    expect(api.callsTo('PUT', '/college/students/1').length).toBe(1);
    expect(text('error-nameEn')).toBeNull();
    expect(text('error-nameAr')).toBe('Enter the Arabic name.');
    expect(text('error-mobile')).toBe('Mobile is required.');
    for (const [key, message] of [['guardianName', 'Guardian name is required.'], ['guardianMobile', 'Guardian mobile is required.'], ['city', 'City is required.'], ['certificateType', 'Certificate type is required.'], ['schoolName', 'School name is required.'], ['graduationYear', 'Graduation year is required.'], ['previousScore', 'Previous score is required.']]) {
      expect(text(`error-${key}`)).toBe(message);
    }
  });

  it('F5.6 (point 9): Arabic Name and Mobile are marked like the other required fields (no "(optional)")', () => {
    const { click, element } = render();
    click('button-add-student');
    const labels = [...element.querySelectorAll('[data-testid="modal-student"] .ca-field, [data-testid="modal-student"] label')].map((label) => label.childNodes[0]?.textContent?.trim() ?? '');
    expect(labels).toContain('Arabic Name');
    expect(labels).toContain('Mobile');
    expect(labels.filter((label) => label.includes('(optional)'))).toEqual(['Guardian occupation (optional)']);
  });

  it('F5.5: Freshman and Sophomore lock the Department on "General Division"; Junior and Senior unlock it, empty and required', () => {
    const { click, id, text, select, type, options, api } = render();
    click('button-add-student');
    const department = () => id<HTMLSelectElement>('select-student-department')!;
    expect(department().disabled).toBe(true);
    expect(options('select-student-department')).toEqual([['', 'General Division']]);
    expect(text('text-student-general-division-hint')).toBe(GENERAL_DIVISION_DEPARTMENT_MESSAGE);
    select('select-student-level', 'Junior');
    expect(department().disabled).toBe(false);
    expect(department().value).toBe('');
    expect(text('text-student-form-error')).toBe(DEPARTMENT_MESSAGE);
    expect(text('text-student-general-division-hint')).toBeNull();
    select('select-student-department', '1');
    select('select-student-level', 'Sophomore');
    expect([department().disabled, department().value]).toEqual([true, '']);
    select('select-student-level', 'Senior');
    expect([department().disabled, department().value]).toEqual([false, '']);
    select('select-student-department', '2');
    select('select-student-level', 'Freshman');
    type('input-student-name-en', 'Nour Hany Saad');
    type('input-student-national-id', '30501011234577');
    click('button-save-student');
    expect(api.callsTo('POST', '/college/students')[0].body).toMatchObject({ level: 'Freshman', departmentID: null });
  });

  it('F5.5: Edit to Sophomore sends departmentID null; the select lists active departments plus the current one', () => {
    const page = render({
      prepare: () => {
        collegeState.departments.find((dept) => dept.departmentID === 2)!.status = 'Inactive';
        collegeState.departments.find((dept) => dept.departmentID === 3)!.status = 'Inactive';
      },
    });
    page.type('input-student-search', MARIAM());
    page.click('button-edit-student-1');
    const current = collegeState.students.find((item) => item.studentID === 1)!.departmentID;
    expect(current).toBe(2);
    expect(page.options('select-student-department').map(([value]) => value)).toEqual(['', '4', '1', '2']);
    page.select('select-student-level', 'Sophomore');
    page.click('button-save-student');
    expect(page.api.callsTo('PUT', '/college/students/1')[0].body).toMatchObject({ level: 'Sophomore', departmentID: null });
  });

  it('F5.5: a department sent for a Freshman shows the API sentence under the select; an unknown key shows in the notice', () => {
    const { click, text, type, api } = render();
    api.fail(/^\/college\/students$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { departmentID: GENERAL_DIVISION_DEPARTMENT_MESSAGE, email: 'The email is already used.' } });
    click('button-add-student');
    type('input-student-name-en', 'Nour Hany Saad');
    type('input-student-national-id', '30501011234577');
    click('button-save-student');
    expect(text('error-departmentID')).toBe(GENERAL_DIVISION_DEPARTMENT_MESSAGE);
    expect(text('text-student-form-error')).toBe('The email is already used.');
  });

  describe('F10.2 B and C: checks of the Add and Edit pop-up', () => {
    const openEdit = (page: ReturnType<typeof render>) => {
      page.type('input-student-search', MARIAM());
      page.click('button-edit-student-1');
    };

    it('the previous score input has min 0, max 100 and step 0.01', () => {
      const { click, id } = render();
      click('button-add-student');
      const input = id<HTMLInputElement>('input-student-previousScore')!;
      expect([input.getAttribute('min'), input.getAttribute('max'), input.getAttribute('step')]).toEqual(['0', '100', '0.01']);
    });

    it('Add: 74.99 is refused with the sentence under the input; 75 is sent', () => {
      const { click, text, type, api } = render();
      click('button-add-student');
      fillStudent(type);
      type('input-student-previousScore', '74.99');
      click('button-save-student');
      expect(text('error-previousScore')).toBe(PREVIOUS_SCORE_MIN_MESSAGE);
      expect(api.callsTo('POST', '/college/students')).toEqual([]);
      type('input-student-previousScore', '75');
      click('button-save-student');
      expect(api.callsTo('POST', '/college/students').length).toBe(1);
      expect(api.callsTo('POST', '/college/students')[0].body).toMatchObject({ previousScore: 75 });
    });

    it('Add: 101 is refused', () => {
      const page = render();
      page.click('button-add-student');
      fillStudent(page.type);
      page.type('input-student-previousScore', '101');
      page.click('button-save-student');
      expect(page.text('error-previousScore')).toBe(PREVIOUS_SCORE_RANGE_MESSAGE);
      expect(page.api.callsTo('POST', '/college/students')).toEqual([]);
    });

    it('Edit: 101 is refused', () => {
      const page = render();
      openEdit(page);
      page.type('input-student-previousScore', '101');
      page.click('button-save-student');
      expect(page.text('error-previousScore')).toBe(PREVIOUS_SCORE_RANGE_MESSAGE);
      expect(page.api.callsTo('PUT', '/college/students/1')).toEqual([]);
    });

    it('Edit: 40 has no minimum and is sent', () => {
      const page = render();
      openEdit(page);
      page.type('input-student-previousScore', '40');
      page.click('button-save-student');
      expect(page.api.callsTo('PUT', '/college/students/1')[0].body).toMatchObject({ previousScore: 40 });
    });

    it('the API previousScore message wins under the same input', () => {
      const { click, text, type, api } = render();
      api.fail(/^\/college\/students$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { previousScore: 'The score must be at least 80.' } });
      click('button-add-student');
      fillStudent(type);
      click('button-save-student');
      expect(text('error-previousScore')).toBe('The score must be at least 80.');
    });

    it('Add: wrong Arabic and English names, mobiles and city show their sentences and nothing is sent', () => {
      const { click, text, type, api } = render();
      click('button-add-student');
      fillStudent(type);
      type('input-student-name-en', 'نور سعد');
      type('input-student-name-ar', 'Nour Saad');
      type('input-student-mobile', '0100');
      type('input-student-guardianMobile', '+20 111 000 0000');
      type('input-student-city', 'Cairo 5');
      click('button-save-student');
      expect(text('error-nameEn')).toBe(NAME_EN_INVALID);
      expect(text('error-nameAr')).toBe(NAME_AR_INVALID);
      expect(text('error-mobile')).toBe(MOBILE_INVALID);
      expect(text('error-guardianMobile')).toBe(MOBILE_INVALID);
      expect(text('error-city')).toBe(CITY_INVALID);
      expect(api.callsTo('POST', '/college/students')).toEqual([]);
    });

    it('an empty English name still shows the first-check sentence', () => {
      const { click, text, type } = render();
      click('button-add-student');
      type('input-student-name-ar', 'Nour');
      click('button-save-student');
      expect(text('text-student-form-error')).toBe(STUDENT_REQUIRED_MESSAGE);
    });

    it('F10.2 update: Edit checks every saved value too; an old +20 mobile is refused until it is fixed', () => {
      const page = render({
        prepare: () => {
          const student = collegeState.students.find((item) => item.studentID === 1)!;
          student.mobile = '+20 106 442 9081';
          student.guardianMobile = '+20 102 221 7803';
        },
      });
      openEdit(page);
      page.type('input-student-city', 'Alexandria');
      page.click('button-save-student');
      expect(page.text('error-mobile')).toBe(MOBILE_INVALID);
      expect(page.text('error-guardianMobile')).toBe(MOBILE_INVALID);
      expect(page.api.callsTo('PUT', '/college/students/1')).toEqual([]);
      page.type('input-student-mobile', '01064429081');
      page.type('input-student-guardianMobile', '01022217803');
      page.click('button-save-student');
      expect(page.api.callsTo('PUT', '/college/students/1').length).toBe(1);
    });

    it.each([['Add'], ['Edit']])('%s: a 400 fieldErrors.mobile (duplicate) shows under the Mobile input', (mode) => {
      const page = render();
      const pattern = mode === 'Add' ? /^\/college\/students$/ : /^\/college\/students\/1$/;
      const refuse = () => page.api.fail(pattern, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { mobile: 'This mobile number is already used by another student.' } });
      if (mode === 'Add') {
        refuse();
        page.click('button-add-student');
        fillStudent(page.type);
      } else {
        openEdit(page);
        refuse();
        page.type('input-student-mobile', '01099999999');
      }
      page.click('button-save-student');
      expect(page.text('error-mobile')).toBe('This mobile number is already used by another student.');
      expect(page.text('text-student-form-error')).toBeNull();
    });
  });

  it('Edit: the National ID is read only, the fields are filled, and no password pop-up follows', () => {
    const page = render();
    const { click, id, type, api } = page;
    page.type('input-student-search', MARIAM());
    click('button-edit-student-1');
    expect(id('input-student-national-id')).toBeNull();
    expect(id('text-student-national-id')?.textContent?.trim()).toMatch(/^•{9}\d{4}$/);
    expect(id<HTMLInputElement>('input-student-name-en')!.value).toBe('Mariam Khaled Hassan');
    expect(id<HTMLInputElement>('input-student-guardianName')!.value).not.toBe('');
    type('input-student-mobile', '01000000001');
    const before = api.callsTo('GET', '/college/students').length;
    const advisor = collegeState.students.find((item) => item.studentID === 1)!.advisorStaffID;
    click('button-save-student');
    const put = api.callsTo('PUT', '/college/students/1');
    expect(put.length).toBe(1);
    expect(put[0].body).not.toHaveProperty('nationalID');
    expect(advisor).not.toBeNull();
    expect(put[0].body).toHaveProperty('advisorStaffID', advisor);
    expect(put[0].body).toMatchObject({ mobile: '01000000001' });
    expect(id('modal-student')).toBeNull();
    expect(id('dialog-account-created')).toBeNull();
    expect(api.callsTo('GET', '/college/students').length).toBe(before + 1);
  });

  it('Edit: the advisor list follows the department; a new department picks its first instructor', () => {
    const page = render();
    const { click, id, select, options } = page;
    page.type('input-student-search', MARIAM());
    click('button-edit-student-1');
    const isAdvisors = options('select-student-advisor');
    const isIds = collegeState.instructors.filter((item) => item.departmentID === 2 && item.status === 'Active').map((item) => String(item.staffID));
    expect(isAdvisors.map(([value]) => value)).toEqual(isIds);
    select('select-student-department', '1');
    const csIds = collegeState.instructors.filter((item) => item.departmentID === 1 && item.status === 'Active').map((item) => String(item.staffID));
    expect(options('select-student-advisor').map(([value]) => value)).toEqual(csIds);
    expect(id<HTMLSelectElement>('select-student-advisor')!.value).toBe(csIds[0]);
  });

  it('is busy while loading', () => {
    const { element } = render({ prepare: (api) => api.pending.push(/^\/college\/students$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
    expect(studentRows(element)).toEqual([]);
  });

  it('shows the error and loads again on "Try again"', () => {
    const { text, click, api, element } = render({ prepare: (api) => api.fail(/^\/college\/students$/) });
    expect(text('text-students-error')).toBe(STUDENTS_LOAD_ERROR);
    api.clear();
    click('button-students-retry');
    expect(studentRows(element).length).toBe(10);
  });

  it('403 shows the API message', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/students$/, FORBIDDEN) });
    expect(text('text-students-error')).toBe('College Admins only.');
    TestBed.resetTestingModule();
  });

  it('F10.2 update: fieldErrors.graduationYear shows under the Graduation year input of the Add pop-up', () => {
    const { click, text, type, api } = render();
    api.fail(/^\/college\/students$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { graduationYear: "The secondary school year does not match the student's level." } });
    click('button-add-student');
    fillStudent(type);
    click('button-save-student');
    expect(text('error-graduationYear')).toBe("The secondary school year does not match the student's level.");
    expect(text('text-student-form-error')).toBeNull();
  });

  it('F10.2 update: the list shows the level the API sends on every load (nothing kept from before)', () => {
    const page = render();
    page.type('input-student-search', MARIAM());
    const levelOf = () => cells(studentRows(page.element)[0])[2];
    const before = levelOf();
    collegeState.students.find((item) => item.studentID === 1)!.level = before === 'Senior' ? 'Junior' : 'Senior';
    page.type('input-student-search', MARIAM() + ' ');
    page.type('input-student-search', MARIAM());
    expect(levelOf()).not.toBe(before);
  });
});
