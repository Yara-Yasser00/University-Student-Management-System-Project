import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { setMockCollegeRegistration } from '../testing/mock-college-admin.handlers';
import { FORBIDDEN, FakeCollegeApi, collegeApi } from '../college-admin.testing';
import { COLLEGE_DASHBOARD_LOAD_ERROR, CollegeDashboardPage } from './college-dashboard.page';

describe('CollegeDashboardPage', () => {
  let api: FakeCollegeApi;
  let navigated: string[];

  function render(prepare: (api: FakeCollegeApi) => void = () => undefined) {
    const setup = collegeApi();
    api = setup.api;
    prepare(api);
    TestBed.configureTestingModule({ providers: [...setup.providers, provideRouter([])] });
    navigated = [];
    TestBed.inject(Router).navigateByUrl = ((url: string) => {
      navigated.push(url);
      return Promise.resolve(true);
    }) as Router['navigateByUrl'];
    const fixture = TestBed.createComponent(CollegeDashboardPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = (testId: string) => element.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
    return { fixture, element, id };
  }

  it('shows the hero: kicker, college, dean and the signed-in admin', () => {
    const { element } = render();
    expect(element.querySelector('[data-testid="college-hero"]')).not.toBeNull();
    expect(element.textContent).toContain('College Dashboard · 2026/2027 · First Term');
    expect(element.textContent).toContain('Faculty of Computers & Artificial Intelligence');
    expect(element.textContent).toContain('Dean: Prof. Khaled Mahmoud · Signed in as Sara Adel · College Administrator');
  });

  it('shows the four metric cards with the API numbers', () => {
    const { fixture, element } = render();
    const cards = [...element.querySelectorAll('.metric-card')].map((card) => [card.querySelector('p')?.textContent, card.querySelector('small')?.textContent]);
    expect(cards).toEqual([
      ['Students', 'Across 4 levels'],
      ['Instructors', 'Teaching this term'],
      ['Courses', '15 offered this term'],
      ['Departments', 'Active departments'],
    ]);
    const values = fixture.debugElement.queryAll((node) => node.name === 'app-metric-card').map((node) => node.componentInstance.value());
    expect(values).toEqual(['1,842', '12', '27', '4']);
  });

  it('shows the levels with their counts and credits', () => {
    const { id } = render();
    expect(id('level-freshman')?.textContent).toContain('512');
    expect(id('level-freshman')?.textContent).toContain('0+ credits');
    expect(id('level-senior')?.textContent).toContain('411');
    expect(id('level-senior')?.textContent).toContain('108+ credits');
  });

  it('the General Division bar comes first, with no percentages, then the total line', () => {
    const { id } = render();
    const rows = [...id('panel-students-by-department')!.querySelectorAll('.ca-bar-row')];
    expect(rows.map((row) => row.querySelector('.ca-bar-label')?.textContent)).toEqual(['General Division', 'Computer Science', 'Information Systems', 'Information Technology', 'Artificial Intelligence']);
    expect(rows[0].querySelector('strong')?.textContent).toBe('980');
    expect(id('panel-students-by-department')!.textContent).not.toContain('%');
    expect(id('text-division-total')?.textContent).toBe('General Division (Freshman and Sophomore) + departments (Junior and Senior) = 1,842 students');
  });

  it('writes the registration sentence for each state', () => {
    const cases: [Parameters<typeof setMockCollegeRegistration>[0], string, string][] = [
      [{ status: 'Open', manualOverride: 'None', daysUntilChange: 8 }, 'Open', 'Closes in 8 days'],
      [{ status: 'Open', manualOverride: 'None', daysUntilChange: 1 }, 'Open', 'Closes in 1 day'],
      [{ status: 'Scheduled', manualOverride: 'None', daysUntilChange: 5 }, 'Scheduled', 'Opens in 5 days'],
      [{ status: 'Closed', manualOverride: 'None', daysUntilChange: null }, 'Closed', 'The registration window has ended'],
      [{ status: 'Closed', manualOverride: 'ForcedClosed', daysUntilChange: null }, 'Closed', 'Closed manually by the college admin'],
      [{ status: 'Open', manualOverride: 'ForcedOpen', daysUntilChange: null }, 'Open', 'Reopened manually by the college admin'],
    ];
    for (const [state, status, sentence] of cases) {
      TestBed.resetTestingModule();
      const { id } = render(() => setMockCollegeRegistration(state));
      expect(id('text-registration-status')?.textContent).toBe(status);
      expect(id('text-registration-sentence')?.textContent).toBe(sentence);
      expect(id('button-attention-RegistrationStatus')?.textContent).toContain(`Registration · ${sentence}`);
    }
  });

  it('every Needs attention row and the registration card open their page', () => {
    const { id } = render();
    for (const type of ['ResultsAwaitingApproval', 'ExamConflicts', 'RegistrationStatus', 'SchedulesUnpublished']) id(`button-attention-${type}`)!.click();
    id('button-college-registration')!.click();
    expect(navigated).toEqual(['/admin/college/results', '/admin/college/exams', '/admin/college/registration-period', '/admin/college/lecture-schedule', '/admin/college/registration-period']);
    expect(id('button-attention-ExamConflicts')?.textContent).toContain('3');
    expect(id('button-attention-ExamConflicts')?.textContent).toContain('Exam timetable conflicts');
  });

  it('shows the success ring with the API numbers and the course count', () => {
    const { id } = render();
    expect(id('text-success-percent')?.textContent).toBe('84%');
    expect(id('text-success-passed')?.textContent).toBe('47');
    expect(id('text-success-failed')?.textContent).toBe('9');
    expect(id('text-success-basis')?.textContent).toMatch(/^Based on \d+ courses? with approved results$/);
  });

  it('shows "No approved results yet" when the success rate is null', () => {
    const { id } = render((fake) => fake.changes.push({ pattern: /^\/college\/dashboard$/, change: (body) => ({ ...body, successRate: null }) }));
    expect(id('text-success-empty')?.textContent).toBe('No approved results yet');
    expect(id('text-success-percent')).toBeNull();
  });

  it('is busy while loading', () => {
    const { element } = render((fake) => fake.pending.push(/^\/college\/dashboard$/));
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector('[data-testid="college-hero"]')).toBeNull();
  });

  it('shows the error and loads again on "Try again"', () => {
    const { fixture, id } = render((fake) => fake.fail(/^\/college\/dashboard$/));
    expect(id('text-college-dashboard-error')?.textContent).toBe(COLLEGE_DASHBOARD_LOAD_ERROR);
    api.clear();
    id('button-college-dashboard-retry')!.click();
    fixture.detectChanges();
    expect(id('college-hero')).not.toBeNull();
    expect(api.callsTo('GET', '/college/dashboard').length).toBe(2);
  });

  it('403 shows the API message', () => {
    const { id } = render((fake) => fake.fail(/^\/college\/dashboard$/, FORBIDDEN));
    expect(id('text-college-dashboard-error')?.textContent).toBe('College Admins only.');
  });
});
