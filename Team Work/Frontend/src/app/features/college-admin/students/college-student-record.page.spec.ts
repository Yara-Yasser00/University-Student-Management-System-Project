import { collegeState } from '../testing/mock-college-admin-data';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeStudentRecordPage, STUDENT_RECORD_LOAD_ERROR } from './college-student-record.page';

describe('CollegeStudentRecordPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeStudentRecordPage, { routeId: '1', ...options });

  it('shows the heading, the info strip and the summary cards', () => {
    const { element, strip, text } = render();
    const mariam = collegeState.students.find((item) => item.studentID === 1)!;
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Mariam Khaled Hassan');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe(`Students · ${mariam.level}`);
    expect(element.querySelector('.page-header p:not(.eyebrow)')?.textContent).toBe('Information Systems · Faculty of Computers & Artificial Intelligence');
    expect(strip()).toEqual([
      ['Student ID', mariam.loginID], ['Level', mariam.level], ['Department', 'Information Systems'], ['Academic Advisor', 'Dr. Amr Nassar'], ['Status', 'Active'], ['University Email', mariam.email],
    ]);
    expect(text('card-program-progress')).toContain(`${mariam.earnedCredits} / 132 credits`);
    expect(element.textContent).toContain(mariam.cumulativeGPA!.toFixed(2));
  });

  it('lists the current courses with the lecture slot', () => {
    const { id } = render();
    const rows = [...id('panel-current-courses')!.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].querySelectorAll('td')[3].textContent).toMatch(/^(Sun|Mon|Tue|Wed|Thu|Sat) \d\d:\d\d–\d\d:\d\d$/);
  });

  it('a General Division student with no GPA, no advisor and no courses', () => {
    const { strip, element, id } = render({
      routeId: '1015',
      prepare: (api) => api.changes.push({ pattern: /^\/college\/students\/1015$/, change: (body) => ({ ...body, advisorStaffID: null, advisorName: null, currentCourses: [], registeredHours: 0 }) }),
    });
    expect(strip()[2]).toEqual(['Department', 'General Division']);
    expect(strip()[3]).toEqual(['Academic Advisor', '—']);
    expect(element.querySelector('app-stat-card')?.textContent).toContain('—');
    expect(id('panel-current-courses')!.textContent).toContain('No courses this term');
  });

  it('Back opens the list', () => {
    const { click, navigated } = render();
    click('button-back-students');
    expect(navigated).toEqual(['/admin/college/students']);
  });

  it('Edit opens the pop-up with the National ID read only, and reloads with the saved record', () => {
    const { click, id, type, element } = render();
    click('button-edit-student');
    expect(id('text-student-national-id')).not.toBeNull();
    expect(id('input-student-national-id')).toBeNull();
    type('input-student-name-en', 'Mariam K. Hassan');
    click('button-save-student');
    expect(id('modal-student')).toBeNull();
    expect(id('dialog-account-created')).toBeNull();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Mariam K. Hassan');
  });

  it('an unknown student shows "Student not found" with Back', () => {
    const { text, click, navigated } = render({ routeId: '999999' });
    expect(text('panel-student-not-found')).toContain('Student not found');
    click('button-back-students');
    expect(navigated).toEqual(['/admin/college/students']);
  });

  it('is busy while loading', () => {
    const { element } = render({ prepare: (api) => api.pending.push(/^\/college\/students\/1$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector('.page-header')).toBeNull();
  });

  it('shows the error and loads again on "Try again"; 403 shows the API message', () => {
    const { text, click, api, element } = render({ prepare: (api) => api.fail(/^\/college\/students\/1$/) });
    expect(text('text-student-record-error')).toBe(STUDENT_RECORD_LOAD_ERROR);
    api.clear();
    click('button-student-record-retry');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Mariam Khaled Hassan');
  });

  it('403 shows the API message', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/students\/1$/, FORBIDDEN) });
    expect(text('text-student-record-error')).toBe('College Admins only.');
  });
});
