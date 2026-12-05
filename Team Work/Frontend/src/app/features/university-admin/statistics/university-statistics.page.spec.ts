import { DebugElement } from '@angular/core';
import { By } from '@angular/platform-browser';
import { MetricCard } from '../../../shared/metric-card/metric-card';
import { UNIVERSITY_FORBIDDEN, renderUniversityPage } from '../university-admin.testing';
import { NO_COLLEGE_RESULTS, NO_FAILED_RESULTS_TERM, UNIVERSITY_STATISTICS_DESCRIPTION, UniversityStatisticsPage } from './university-statistics.page';

const STATS = /^\/university\/statistics$/;
type Body = Record<string, unknown>;
const metricValues = (page: { fixture: { debugElement: DebugElement } }) => page.fixture.debugElement.queryAll(By.directive(MetricCard)).map((card) => (card.componentInstance as MetricCard).value());

describe('UniversityStatisticsPage', () => {
  const render = (options: Parameters<typeof renderUniversityPage>[1] = {}) => renderUniversityPage(UniversityStatisticsPage, options);

  it('main state: heading, the four metrics, the college cards, two bar panels, the comparison table and six failure rows', () => {
    const { element, all, id, text, api } = render();
    expect(api.callsTo('GET', '/university/statistics')[0].query).toEqual({});
    expect(element.querySelector('.page-header h1')?.textContent).toBe('University Statistics');
    expect(element.querySelector('.page-header')?.textContent).toContain(UNIVERSITY_STATISTICS_DESCRIPTION);
    const metrics = all('app-metric-card').map((card) => card.textContent ?? '');
    expect(metrics.length).toBe(4);
    expect(metrics[0]).toContain('Course results assessed');
    expect(metrics[1]).toContain('50 or more');
    expect(metrics[2]).toContain('Below 50');
    expect(metrics[3]).toContain('University-wide');
    expect(element.textContent).not.toContain('Students assessed');
    expect(text('card-college-outcome-EDU')).toContain('3,215 course results assessed');
    expect(text('card-college-outcome-EDU')).toContain('2,765 passed');
    expect(text('row-comparison-EDU')).toContain('86%');
    expect(text('panel-students-by-level')).toContain('% passed');
    expect(text('panel-students-by-college')).toContain('Education');
    expect(text('panel-students-by-college')).not.toContain('Faculty of');
    expect(all('[data-testid^="row-comparison-"]').length).toBe(5);
    expect(all('[data-testid^="row-failure-"]').length).toBe(6);
    expect(id('text-no-failures')).toBeNull();
  });

  it('the page shows the API numbers as sent (no computing): a changed total shows as is', () => {
    const page = render({ prepare: (api) => api.changes.push({ pattern: STATS, change: (body) => ({ ...body, totals: { assessed: 12345, passed: 1, failed: 2, successRate: 77 } }) }) });
    expect(metricValues(page)).toEqual(['12,345', '1', '2', '77%']);
  });

  it('changing the term sends termID and shows that term', () => {
    const { options, select, api, id } = render();
    const terms = options('select-stat-term');
    expect(terms.length).toBeGreaterThan(1);
    const other = terms[1][0];
    select('select-stat-term', other);
    expect(api.callsTo('GET', '/university/statistics').at(-1)!.query).toEqual({ termID: other });
    expect(id<HTMLSelectElement>('select-stat-term')!.value).toBe(other);
  });

  it('a college with no results shows the empty ring and "No results yet"', () => {
    const { text, id } = render({
      prepare: (api) => api.changes.push({ pattern: STATS, change: (body) => ({ ...body, byCollege: (body['byCollege'] as Body[]).map((row) => (row['collegeCode'] === 'TH' ? { ...row, assessed: 0, passed: 0, failed: 0, successRate: 0 } : row)) }) }),
    });
    expect(text('text-no-results-TH')).toBe(NO_COLLEGE_RESULTS);
    expect(text('card-college-outcome-TH')).not.toContain('course results assessed');
    expect(id('text-no-results-EDU')).toBeNull();
  });

  it('no failed results: "No failed results in this term."', () => {
    const { text, all } = render({ prepare: (api) => api.changes.push({ pattern: STATS, change: (body) => ({ ...body, topFailureCourses: [] }) }) });
    expect(text('text-no-failures')).toBe(NO_FAILED_RESULTS_TERM);
    expect(all('[data-testid^="row-failure-"]').length).toBe(0);
  });

  it('404: "No published results yet" and no term select', () => {
    const { text, id } = render({ prepare: (api) => api.fail(STATS, { status: 404, code: 'not_found', message: 'No term has published results yet.' }) });
    expect(text('panel-university-statistics-empty')).toContain('No published results yet');
    expect(id('select-stat-term')).toBeNull();
  });

  it('an error shows Try again, which loads again', () => {
    const page = render({ prepare: (api) => api.fail(STATS) });
    expect(page.text('text-university-statistics-error')).toContain('Try again');
    page.api.clear();
    page.click('button-university-statistics-retry');
    expect(page.id('card-college-outcome-FCAI')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    const page = render({ prepare: (api) => api.fail(STATS, UNIVERSITY_FORBIDDEN) });
    expect(page.text('text-university-statistics-error')).toBe('University Admins only.');
  });
});
