import { TestBed } from '@angular/core/testing';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { CollegeResultsPage, RESULTS_DESCRIPTION, RESULTS_LOAD_ERROR } from './college-results.page';

describe('CollegeResultsPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => (TestBed.resetTestingModule(), renderCollegePage(CollegeResultsPage, options));
  const card = (page: ReturnType<typeof render>, key: string) => page.id(`card-results-${key}`)!.querySelector('strong')?.textContent;

  it('heading, description and the four cards (Draft adds Returned)', () => {
    const page = render();
    expect(page.element.querySelector('.page-header h1')?.textContent).toBe('Results');
    expect(page.element.querySelector('.page-header')?.textContent).toContain(RESULTS_DESCRIPTION);
    expect(['draft', 'submitted', 'approved', 'published'].map((key) => card(page, key))).toEqual(['5', '5', '2', '3']);
    expect(page.id('card-results-submitted')!.textContent).toContain('Waiting for your approval');
  });

  it('the table: every course, the pass rate pill or "—", the status pill', () => {
    const page = render();
    expect(page.text('text-results-count')).toBe('15 courses');
    const row = page.id('row-result-220')!;
    expect(row.textContent).toContain('AI 220');
    expect(row.textContent).toContain('Dr. Nabil Farouk');
    expect(row.querySelector('.status-pill.status-warn')?.textContent).toBe('82%');
    expect(page.id('row-result-301')!.textContent).toContain('—');
    expect(page.id('row-result-410')!.querySelector('.status-pill.status-active')?.textContent).toBe('100%');
    expect(page.id('row-result-221')!.querySelector('.status-pill.status-warn')?.textContent).toBe('78%');
  });

  it('the filters: level and status; the cards follow the level only', () => {
    const page = render();
    page.select('select-results-level', 'Junior');
    page.select('select-results-status', 'Submitted');
    expect(page.text('text-results-count')).toBe('2 courses');
    expect(card(page, 'submitted')).toBe('2');
    expect(card(page, 'published')).toBe('1');
    expect(page.api.calls.at(-1)?.query).toEqual({ level: 'Junior', status: 'Submitted' });
    expect(page.options('select-results-status').map(([value]) => value)).toEqual(['', 'Draft', 'Submitted', 'Approved', 'Returned', 'Published']);
  });

  it('Open goes to the result detail', () => {
    const page = render();
    page.click('button-open-result-IS-330');
    expect(page.navigated).toEqual(['/admin/college/results/330']);
  });

  it('empty state when no course matches', () => {
    const page = render();
    page.select('select-results-level', 'Senior');
    page.select('select-results-status', 'Published');
    expect(page.element.textContent).toContain('No courses found');
  });

  it('loading, error with Try again, and 403', () => {
    const loading = render({ prepare: (api) => api.pending.push(/^\/college\/results$/) });
    expect(loading.element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    const failing = render({ prepare: (api) => api.fail(/^\/college\/results$/) });
    expect(failing.text('text-results-error')).toBe(RESULTS_LOAD_ERROR);
    failing.api.clear();
    failing.click('button-results-retry');
    expect(failing.id('table-results')).not.toBeNull();
    expect(render({ prepare: (api) => api.fail(/^\/college\/results$/, FORBIDDEN) }).text('text-results-error')).toBe('College Admins only.');
  });
});
