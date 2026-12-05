import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeDepartmentRecordPage } from './college-department-record.page';

describe('CollegeDepartmentRecordPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeDepartmentRecordPage, { routeId: '2', ...options });

  it('shows the eyebrow, the name, the head line and the four metrics', () => {
    const { element, fixture } = render();
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Departments · IS');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Information Systems');
    expect(element.querySelector('.page-header')?.textContent).toContain('Head of Department: Dr. Amr Nassar');
    const metrics = fixture.debugElement.queryAll((node) => node.name === 'app-metric-card').map((node) => [node.componentInstance.label(), node.componentInstance.value(), node.componentInstance.detail()]);
    expect(metrics.map(([label, , detail]) => [label, detail])).toEqual([['Students', 'Junior and Senior'], ['Courses', 'In the catalogue'], ['Instructors', 'Faculty members'], ['Status', expect.any(String)]]);
    expect(metrics[1][1]).toBe('12');
    expect(metrics[2][1]).toBe('4');
    expect(metrics[3][1]).toBe('Active');
  });

  it('the level bars note General Division on Freshman and Sophomore', () => {
    const { id } = render();
    const panel = id('panel-students-by-level')!.textContent!;
    expect(panel).toContain('Freshman');
    expect(panel).toContain('Senior');
    expect(panel.match(/General Division/g)?.length).toBe(2);
  });

  it('the Instructors table uses the rank formatter; the Courses table has the Type', () => {
    const { id } = render();
    const instructors = [...id('panel-department-instructors')!.querySelectorAll('tbody tr')].map((tr) => tr.textContent);
    expect(instructors.length).toBe(4);
    expect(instructors.find((row) => row?.includes('Dr. Amr Nassar'))).toContain('Associate Professor');
    const courses = [...id('panel-department-courses')!.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()));
    expect(courses.length).toBe(12);
    expect(courses.find((row) => row[0] === 'IS 301')).toEqual(['IS 301', 'Database Systems', 'Junior', '3', 'Lecture + Section']);
  });

  it('no head, no instructors and no courses: a dash and two empty states', () => {
    const { element, id } = render({
      prepare: (api) => api.changes.push({ pattern: /^\/college\/departments\/2$/, change: (body) => ({ ...body, headStaffID: null, headName: null, instructors: [], courses: [] }) }),
    });
    expect(element.querySelector('.page-header')?.textContent).toContain('Head of Department: —');
    expect(id('panel-department-instructors')!.textContent).toContain('No instructors in this department');
    expect(id('panel-department-courses')!.textContent).toContain('No courses in this department');
  });

  it('a lecture-only course shows "Lecture"', () => {
    const { id } = render({
      prepare: (api) => api.changes.push({ pattern: /^\/college\/departments\/2$/, change: (body) => ({ ...body, courses: [{ courseID: 1, code: 'IS 110', name: 'Intro', level: 'Freshman', creditHours: 2, activityType: 'None' }] }) }),
    });
    expect(id('panel-department-courses')!.querySelector('tbody tr')!.textContent).toContain('Lecture');
    expect(id('panel-department-courses')!.querySelector('tbody tr')!.textContent).not.toContain('Lecture +');
  });

  it('Back goes to the list; Edit opens the pop-up and a save reloads the record', () => {
    const { click, navigated, id, type, api } = render();
    click('button-back-departments');
    expect(navigated).toEqual(['/admin/college/departments']);
    click('button-edit-department');
    expect(id('modal-department')).not.toBeNull();
    type('input-department-name', 'Info Systems');
    click('button-save-department');
    expect(id('modal-department')).toBeNull();
    expect(api.callsTo('GET', '/college/departments/2').length).toBe(2);
  });

  it('an unknown department shows "Department not found" with Back', () => {
    const { text, click, navigated } = render({ routeId: '999' });
    expect(text('panel-department-not-found')).toContain('Department not found');
    click('button-back-departments');
    expect(navigated).toEqual(['/admin/college/departments']);
  });

  it('is busy while loading', () => {
    const busy = render({ prepare: (api) => api.pending.push(/^\/college\/departments\/2$/) });
    expect(busy.element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
  });

  it('403 shows the API message', () => {
    const forbidden = render({ prepare: (api) => api.fail(/^\/college\/departments\/2$/, FORBIDDEN) });
    expect(forbidden.text('text-department-record-error')).toBe('College Admins only.');
  });

  it('an error shows Try again', () => {
    const failed = render({ prepare: (api) => api.fail(/^\/college\/departments\/2$/) });
    expect(failed.text('text-department-record-error')).toBe('Cannot load this department. Try again in a moment.');
    failed.api.clear();
    failed.click('button-department-record-retry');
    expect(failed.id('panel-department-courses')).not.toBeNull();
  });
});
