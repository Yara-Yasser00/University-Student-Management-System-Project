import { collegeState } from '../testing/mock-college-admin-data';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeCourseRecordPage, LAST_TERM_NOTE, NO_RESULTS_NOTE } from './college-course-record.page';

describe('CollegeCourseRecordPage', () => {
  const idOf = (code: string) => String(collegeState.courses.find((item) => item.code === code)!.courseID);
  const open = (department: string, code: string, options: Parameters<typeof renderCollegePage>[1] = {}) =>
    renderCollegePage(CollegeCourseRecordPage, { ...options, params: { department, course: code === '999' ? '999' : String(seedIds[code]) } });
  const seedIds: Record<string, number> = { 'IS 301': 4, 'IS 440': 9, 'CS 315': 15, 'CS 101': 10 };

  it('the seed ids used here match the mock', () => {
    renderCollegePage(CollegeCourseRecordPage, { params: { department: '2', course: '4' } });
    for (const [code, value] of Object.entries(seedIds)) expect(idOf(code)).toBe(String(value));
  });

  it('shows the eyebrow, the title, "Offered to" with names, the buttons and the info strip', () => {
    const { element, strip, id } = open('2', 'IS 301');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Courses · IS · Junior');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('IS 301 · Database Systems');
    expect(element.querySelector('.page-header')?.textContent).toContain('Offered to: Information Systems');
    expect(id('button-back-scope')!.textContent).toContain('Back to IS courses');
    expect(id('button-edit-course')).not.toBeNull();
    expect(strip()).toEqual([
      ['Offered to', 'Information Systems'], ['Level', 'Junior'], ['Credit Hours', '3'], ['Type', 'Lecture + Section'], ['Prerequisite', 'IS 215 · File Organization'], ['Status', 'Active'],
    ]);
  });

  it('a shared course lists the department names', () => {
    const { element } = open('1', 'CS 315');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Courses · CS · Junior');
    expect(element.querySelector('.page-header')?.textContent).toContain('Offered to: Computer Science · Information Systems');
  });

  it('a general course: "General" eyebrow, all departments, back to general courses', () => {
    const { element, id, strip } = open('GENERAL', 'CS 101');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Courses · General · Freshman');
    expect(element.querySelector('.page-header')?.textContent).toContain('Offered to: All departments (general course)');
    expect(strip()[0]).toEqual(['Offered to', 'All departments (general course)']);
    expect(id('button-back-scope')!.textContent).toContain('Back to general courses');
  });

  it('This term: Scheduled, the lecture and the groups with times and rooms', () => {
    const { id } = open('2', 'IS 301');
    const panel = id('panel-course-this-term')!;
    expect(panel.textContent).toContain('Scheduled');
    expect([...panel.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Meeting', 'Taught by', 'Time', 'Room']);
    const lines = [...panel.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()));
    expect(lines[0]).toEqual(['Lecture', 'Dr. Amr Nassar', 'Sun 09:00–12:00', 'CS-204']);
    expect(lines[1][0]).toBe('Section 1');
    expect(lines[1][2]).toMatch(/^[A-Z][a-z]{2} \d\d:\d\d–\d\d:\d\d$/);
  });

  it('Enrollment and results: the ring, enrolled, the pass rate and the note', () => {
    const { id, fixture } = open('2', 'IS 301');
    const rate = collegeState.courses.find((item) => item.code === 'IS 301')!.lastTermSuccessRate;
    expect(fixture.debugElement.query((node) => node.name === 'app-ring').componentInstance.value()).toBe(rate);
    expect(id('text-course-enrolled')!.textContent).not.toBe('0');
    expect(id('text-course-pass-rate')!.textContent).toBe(`${rate}%`);
    expect(id('text-course-results-note')!.textContent).toBe(LAST_TERM_NOTE);
  });

  it('not offered and no published results: the empty state, an empty ring and the note', () => {
    const { id } = open('2', 'IS 440');
    const panel = id('panel-course-this-term')!;
    expect(panel.textContent).toContain('Not offered');
    expect(panel.textContent).toContain('Not offered this term');
    expect(panel.textContent).toContain('Schedule it from the Lecture Schedule page.');
    expect(id('ring-empty')).not.toBeNull();
    expect(id('text-course-enrolled')!.textContent).toBe('0');
    expect(id('text-course-pass-rate')!.textContent).toBe('—');
    expect(id('text-course-results-note')!.textContent).toBe(NO_RESULTS_NOTE);
  });

  it('Back goes to the scope table; Edit opens the pop-up with the departments and reloads after a save', () => {
    const { click, navigated, id, api, type } = open('2', 'IS 301');
    click('button-back-scope');
    expect(navigated).toEqual(['/admin/college/courses/2']);
    click('button-edit-course');
    expect(id('modal-course')!.textContent).toContain('Edit IS 301');
    expect(id<HTMLInputElement>('check-course-department-IS')!.checked).toBe(true);
    type('input-course-name', 'Database Systems I');
    click('button-save-course');
    expect(id('modal-course')).toBeNull();
    expect(api.callsTo('GET', '/college/courses/4').length).toBe(2);
  });

  it('an unknown course shows "Course not found" with Back to courses', () => {
    const { text, click, navigated } = open('2', '999');
    expect(text('panel-course-not-found')).toContain('Course not found');
    click('button-back-courses');
    expect(navigated).toEqual(['/admin/college/courses']);
  });

  it('a course outside the department of the URL shows "Course not found"', () => {
    const { text } = open('3', 'IS 301');
    expect(text('panel-course-not-found')).toContain('Course not found');
  });

  it('is busy while loading', () => {
    const { element } = open('2', 'IS 301', { prepare: (api) => api.pending.push(/^\/college\/courses\/4$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
  });

  it('an error shows Try again', () => {
    const { text, api, click, id } = open('2', 'IS 301', { prepare: (fake) => fake.fail(/^\/college\/courses\/4$/) });
    expect(text('text-course-record-error')).toBe('Cannot load this course. Try again in a moment.');
    api.clear();
    click('button-course-record-retry');
    expect(id('panel-course-results')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    const { text } = open('2', 'IS 301', { prepare: (api) => api.fail(/^\/college\/courses\/4$/, FORBIDDEN) });
    expect(text('text-course-record-error')).toBe('College Admins only.');
  });
});
