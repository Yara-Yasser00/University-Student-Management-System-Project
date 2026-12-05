import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeInstructorRecordPage, INSTRUCTOR_RECORD_LOAD_ERROR } from './college-instructor-record.page';

describe('CollegeInstructorRecordPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeInstructorRecordPage, { routeId: '101', ...options });

  it('shows the heading, the info strip and the four metrics', () => {
    const { element, strip, fixture } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Dr. Amr Nassar');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Instructors · Information Systems');
    expect(strip().map(([label]) => label)).toEqual(['Staff ID', 'Department', 'Academic Rank', 'University Email', 'Mobile', 'Status']);
    expect(strip()[0]).toEqual(['Staff ID', 'INS-0048']);
    expect(strip()[2]).toEqual(['Academic Rank', 'Associate Professor']);
    const metrics = fixture.debugElement.queryAll((node) => node.name === 'app-metric-card').map((node) => [node.componentInstance.label(), node.componentInstance.value()]);
    expect(metrics.map(([label]) => label)).toEqual(['Courses', 'Teaching hours', 'Advisees', 'Groups']);
    expect(metrics[0][1]).toBe('5');
    expect(metrics[2][1]).toBe('17');
  });

  it('lists the teaching load with the Groups column and the advisees', () => {
    const { id } = render();
    expect([...id('panel-teaching-load')!.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['Code', 'Course', 'Level', 'Lecture', 'Room', 'Groups']);
    expect(id('panel-teaching-load')!.querySelectorAll('tbody tr').length).toBe(5);
    expect(id('panel-advisees')!.querySelectorAll('tbody tr').length).toBe(17);
  });

  it('empty teaching load and no advisees; a null GPA and the General Division', () => {
    const { id } = render({
      prepare: (api) => api.changes.push({ pattern: /^\/college\/instructors\/101$/, change: (body) => ({ ...body, teachingLoad: [], advisees: [] }) }),
    });
    expect(id('panel-teaching-load')!.textContent).toContain('No courses this term');
    expect(id('panel-advisees')!.textContent).toContain('No advisees');
  });

  it('an advisee with no GPA and no department shows "—" and General Division', () => {
    const { id } = render({
      prepare: (api) => api.changes.push({
        pattern: /^\/college\/instructors\/101$/,
        change: (body) => ({ ...body, advisees: [{ studentID: 9, loginID: 'ST-2026-0001', nameEn: 'New Student', level: 'Freshman', departmentName: null, cumulativeGPA: null }] }),
      }),
    });
    const cells = [...id('panel-advisees')!.querySelectorAll('tbody td')].map((cell) => cell.textContent?.trim());
    expect(cells.slice(1)).toEqual(['Freshman', 'General Division', '—']);
  });

  it('Edit opens the pop-up with "Cannot be changed"', () => {
    const { click, text } = render();
    click('button-edit-instructor');
    expect(text('text-instructor-national-id')).toBe('Cannot be changed');
  });

  it('an unknown instructor shows "Instructor not found" with Back', () => {
    const { text, click, navigated } = render({ routeId: '999999' });
    expect(text('panel-instructor-not-found')).toContain('Instructor not found');
    click('button-back-instructors');
    expect(navigated).toEqual(['/admin/college/instructors']);
  });

  it('is busy while loading', () => {
    const { element } = render({ prepare: (api) => api.pending.push(/^\/college\/instructors\/101$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
  });

  it('shows the error and loads again on "Try again"', () => {
    const { text, click, api, element } = render({ prepare: (api) => api.fail(/^\/college\/instructors\/101$/) });
    expect(text('text-instructor-record-error')).toBe(INSTRUCTOR_RECORD_LOAD_ERROR);
    api.clear();
    click('button-instructor-record-retry');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Dr. Amr Nassar');
  });

  it('403 shows the API message', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/instructors\/101$/, FORBIDDEN) });
    expect(text('text-instructor-record-error')).toBe('College Admins only.');
  });
});
