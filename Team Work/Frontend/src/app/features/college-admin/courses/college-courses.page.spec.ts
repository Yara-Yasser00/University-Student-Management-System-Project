import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeCoursesPage } from './college-courses.page';

describe('CollegeCoursesPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeCoursesPage, options);
  const cards = (element: HTMLElement) => [...element.querySelectorAll('article.ins-course-card')];

  it('shows the heading and the General Courses card first; one request (the summary)', () => {
    const { element, id, api } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Courses');
    expect(element.querySelector('.page-header')?.textContent).toContain('Choose a department, or the general courses, to manage the courses.');
    expect(cards(element)[0].getAttribute('data-testid')).toBe('card-general-courses');
    const general = id('card-general-courses')!;
    expect(general.querySelector('.ins-code')?.textContent).toBe('GEN');
    expect(general.textContent).toContain('Offered to: All departments');
    expect([...general.querySelectorAll('.ins-course-stats div')].map((div) => div.textContent?.trim())).toEqual(['5Courses', '5Active', 'AllDepartments']);
    expect(api.calls.map((call) => call.path).filter((path) => path.startsWith('/college/'))).toEqual(['/college/courses/summary']);
  });

  it('then one card per department with code, status, name, head and the summary numbers', () => {
    const { element, id } = render();
    expect(cards(element).length).toBe(5);
    const is = id('card-department-2')!;
    expect(is.querySelector('.ins-code')?.textContent).toBe('IS');
    expect(is.querySelector('h2')?.textContent).toBe('Information Systems');
    expect(is.textContent).toContain('Head: Dr. Amr Nassar');
    expect(is.textContent).toContain('Active');
    expect([...is.querySelectorAll('.ins-course-stats div')].map((div) => div.textContent?.trim())).toEqual(['12Courses', '12Active', '17Students']);
  });

  it('every number comes from the summary; no head shows the dash', () => {
    const { id } = render({
      prepare: (api) => api.changes.push({
        pattern: /^\/college\/courses\/summary$/,
        change: () => ({ general: { courseCount: 9, activeCount: 7 }, departments: [{ departmentID: 7, code: 'DS', name: 'Data Science', headName: null, status: 'Inactive', courseCount: 3, activeCount: 1, studentCount: 0 }] }),
      }),
    });
    expect(id('text-general-course-count')?.textContent).toBe('9');
    expect(id('text-general-active-count')?.textContent).toBe('7');
    expect(id('card-department-7')!.textContent).toContain('Head: —');
    expect(id('card-department-7')!.textContent).toContain('Inactive');
  });

  it('Open courses goes to the department or to GENERAL', () => {
    const { click, navigated } = render();
    click('button-open-department-GENERAL');
    click('button-open-department-2');
    expect(navigated).toEqual(['/admin/college/courses/GENERAL', '/admin/college/courses/2']);
  });

  it('is busy while loading', () => {
    const { element } = render({ prepare: (api) => api.pending.push(/^\/college\/courses\/summary$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
  });

  it('an error shows Try again', () => {
    const { text, api, click, element } = render({ prepare: (fake) => fake.fail(/^\/college\/courses\/summary$/) });
    expect(text('text-courses-summary-error')).toBe('Cannot load the courses. Try again in a moment.');
    api.clear();
    click('button-courses-summary-retry');
    expect(cards(element).length).toBe(5);
  });

  it('403 shows the API message', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/courses\/summary$/, FORBIDDEN) });
    expect(text('text-courses-summary-error')).toBe('College Admins only.');
  });
});
