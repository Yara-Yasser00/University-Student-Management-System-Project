import { universityState } from '../../college-admin/testing/mock-university-data';
import { UNIVERSITY_FORBIDDEN, renderUniversityPage } from '../university-admin.testing';
import { UniversityDashboardPage } from './university-dashboard.page';

describe('UniversityDashboardPage', () => {
  const render = (options: Parameters<typeof renderUniversityPage>[1] = {}) => renderUniversityPage(UniversityDashboardPage, options);

  it('shows the hero, the four totals and the five college cards', () => {
    const { element, text, all } = render();
    expect(text('text-signed-in-name')).toBe('Hany Abbas');
    expect(all('app-metric-card').length).toBe(4);
    expect(all('[data-testid^="card-college-"]').map((card) => card.getAttribute('data-testid'))).toEqual(['card-college-ALS', 'card-college-EDU', 'card-college-FCAI', 'card-college-SCI', 'card-college-TH']);
    expect(text('text-card-admin-EDU')).toBe('Admin: Mohamed Fathy');
    expect(element.textContent).toContain('3,420');
  });

  it('a college without an active admin, no registration period and no success rate show their empty texts', () => {
    const { text, id } = render({ prepare: (api) => api.changes.push({ pattern: /^\/university\/dashboard$/, change: (body) => ({ ...body, colleges: (body['colleges'] as Record<string, unknown>[]).map((card) => (card['collegeCode'] === 'EDU' ? { ...card, successRate: null } : card)) }) }) });
    expect(text('text-card-admin-TH')).toBe('No active College Admin');
    expect(text('registration-TH')).toContain('—');
    expect(id('rate-EDU')!.querySelector('[data-testid="text-rate-empty"]')?.textContent).toBe('—');
    expect(id('rate-SCI')!.textContent).toContain('82%');
  });

  it('lists the Needs attention rows as sent, and each opens its page', () => {
    const { all, click, navigated } = render();
    const keys = all('[data-testid^="button-attention-"]').map((row) => row.getAttribute('data-testid'));
    expect(keys[0]).toBe('button-attention-CollegeWithoutAdmin-TH');
    click('button-attention-CollegeWithoutAdmin-TH');
    click('button-attention-ResultsAwaitingApproval-SCI');
    expect(navigated).toEqual(['/admin/system/college-admins', '/admin/system/colleges/SCI']);
  });

  it('a card opens the college record; a deactivated college is listed under Needs attention', () => {
    const { click, navigated, all } = render({ prepare: () => (universityState.colleges.find((item) => item.collegeCode === 'ALS')!.status = 'Inactive') });
    click('card-college-ALS');
    expect(navigated).toEqual(['/admin/system/colleges/ALS']);
    expect(all('[data-testid="button-attention-CollegeDeactivated-ALS"]').length).toBe(1);
  });

  it('"Nothing needs attention right now." when the list is empty', () => {
    const { text } = render({ prepare: (api) => api.changes.push({ pattern: /^\/university\/dashboard$/, change: (body) => ({ ...body, needsAttention: [] }) }) });
    expect(text('text-attention-empty')).toBe('Nothing needs attention right now.');
  });

  it('shows the error with Try again', () => {
    const page = render({ prepare: (api) => api.fail(/^\/university\/dashboard$/) });
    expect(page.text('text-university-dashboard-error')).toContain('Try again');
    page.api.clear();
    page.click('button-university-dashboard-retry');
    expect(page.id('card-college-FCAI')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    const denied = render({ prepare: (api) => api.fail(/^\/university\/dashboard$/, UNIVERSITY_FORBIDDEN) });
    expect(denied.text('text-university-dashboard-error')).toBe('University Admins only.');
  });
});
