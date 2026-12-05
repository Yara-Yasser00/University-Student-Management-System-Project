import { TestBed } from '@angular/core/testing';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeStatisticsPage, NO_FAILED_RESULTS, NO_PUBLISHED_RESULTS, STATISTICS_DESCRIPTION, STATISTICS_LOAD_ERROR } from './college-statistics.page';

describe('CollegeStatisticsPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => (TestBed.resetTestingModule(), renderCollegePage(CollegeStatisticsPage, options));
  const cards = (element: HTMLElement, panel: string) => [...element.querySelectorAll(`[data-testid="${panel}"] .ca-stat-card > div > strong`)].map((item) => item.textContent);

  it('opens on the latest term: heading, eyebrow and the term select', () => {
    const page = render();
    expect(page.element.querySelector('.page-header h1')?.textContent).toBe('Academic Success Statistics');
    expect(page.element.querySelector('.page-header .eyebrow')?.textContent).toBe('Faculty of Computers & Artificial Intelligence · First Term 2026/2027');
    expect(page.element.querySelector('.page-header')?.textContent).toContain(STATISTICS_DESCRIPTION);
    expect(page.api.callsTo('GET', '/college/statistics')[0].query).toEqual({});
    expect(page.options('select-statistics-term').map(([, label]) => label)).toEqual(['First Term 2026/2027', 'Second Term 2025/2026', 'First Term 2025/2026', 'Second Term 2024/2025']);
    expect(page.id<HTMLSelectElement>('select-statistics-term')!.value).toBe('1');
  });

  it('General Division first, the departments, the four levels; both totals the same', () => {
    const page = render();
    expect(cards(page.element, 'panel-statistics-departments')).toEqual(['General Division', 'Computer Science', 'Information Systems', 'Information Technology', 'Artificial Intelligence']);
    expect(cards(page.element, 'panel-statistics-levels')).toEqual(['Freshman', 'Sophomore', 'Junior', 'Senior']);
    const general = page.id('card-division-general')!.textContent!;
    expect(general).toContain('13 passed · 3 failed');
    expect(general).toContain('16 students assessed · course results');
    expect(page.text('text-statistics-total')).toBe('General Division (Freshman and Sophomore) + departments (Junior and Senior) = 56 students assessed (course results)');
    const sum = (panel: string) => [...page.element.querySelectorAll(`[data-testid="${panel}"] .ca-stat-card > div > small:last-child`)].reduce((total, item) => total + Number(item.textContent!.split(' ')[0]), 0);
    expect(sum('panel-statistics-departments')).toBe(56);
    expect(sum('panel-statistics-levels')).toBe(56);
  });

  it('the failure table: the rows sent (four here) with the rate and the bar', () => {
    const page = render();
    const rows = page.element.querySelectorAll('[data-testid^="row-failure-"]');
    expect(rows.length).toBe(4);
    expect(rows[0].textContent).toContain('STA 201');
    expect(rows[0].textContent).toContain('22%');
    expect((rows[0].querySelector('.ca-bar-track i') as HTMLElement).style.width).toBe('44%');
  });

  it('six failure rows at most; a past term loads with ?termID=', () => {
    const page = render();
    page.select('select-statistics-term', '12');
    expect(page.api.callsTo('GET', '/college/statistics').at(-1)?.query).toEqual({ termID: '12' });
    expect(page.element.querySelector('.page-header .eyebrow')?.textContent).toContain('Second Term 2025/2026');
    expect(page.element.querySelectorAll('[data-testid^="row-failure-"]').length).toBe(6);
  });

  it('F9 (#15): a group with 0 assessed students shows "—", not "0% passed"; other groups keep their rate', () => {
    const zero = (row: { assessed: number }) => ({ ...row, assessed: 0, passed: 0, failed: 0, successRate: 0 });
    const page = render({
      prepare: (api) =>
        api.changes.push({
          pattern: /^\/college\/statistics$/,
          change: (body) => {
            const data = body as { byDivision: { assessed: number }[]; byLevel: { assessed: number; level: string }[] };
            return { ...data, byDivision: [zero(data.byDivision[0]), ...data.byDivision.slice(1)], byLevel: data.byLevel.map((row) => (row.level === 'Freshman' ? zero(row) : row)) };
          },
        }),
    });
    expect(page.text('ring-empty-general')).toBe('—passed');
    expect(page.id('card-division-general')!.textContent).not.toContain('0%');
    expect(page.text('ring-empty-freshman')).toBe('—passed');
    expect(page.id('card-level-freshman')!.textContent).not.toContain('0%');
    expect(page.id('ring-empty-sophomore')).toBeNull();
    expect(page.id('card-level-sophomore')!.querySelector('app-ring, .attendance-ring')).not.toBeNull();
  });

  it('no failed course result: the empty sentence', () => {
    const page = render({ prepare: (api) => api.changes.push({ pattern: /^\/college\/statistics$/, change: (body) => ({ ...body, topFailureCourses: [] }) }) });
    expect(page.id('table-statistics-failures')).toBeNull();
    expect(page.id('panel-statistics-failures')!.textContent).toContain(NO_FAILED_RESULTS);
  });

  it('404: the page-wide empty state and no term filter', () => {
    const page = render({ prepare: (api) => api.fail(/^\/college\/statistics$/, { status: 404, code: 'not_found', message: 'No term has published results yet.' }) });
    expect(page.id('panel-statistics-empty')!.textContent).toContain(NO_PUBLISHED_RESULTS);
    expect(page.id('select-statistics-term')).toBeNull();
    expect(page.id('text-statistics-error')).toBeNull();
  });

  it('loading, error with Try again, and 403', () => {
    const loading = render({ prepare: (api) => api.pending.push(/^\/college\/statistics$/) });
    expect(loading.element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    const failing = render({ prepare: (api) => api.fail(/^\/college\/statistics$/) });
    expect(failing.text('text-statistics-error')).toBe(STATISTICS_LOAD_ERROR);
    failing.api.clear();
    failing.click('button-statistics-retry');
    expect(failing.id('panel-statistics-levels')).not.toBeNull();
    expect(render({ prepare: (api) => api.fail(/^\/college\/statistics$/, FORBIDDEN) }).text('text-statistics-error')).toBe('College Admins only.');
  });
});
