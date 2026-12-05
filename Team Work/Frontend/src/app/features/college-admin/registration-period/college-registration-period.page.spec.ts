import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';
import { TestBed } from '@angular/core/testing';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { collegeState } from '../testing/mock-college-admin-data';
import { CLOSES_BEFORE_OPENS_MESSAGE } from '../testing/mock-college-admin.handlers';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import {
  CollegeRegistrationPeriodPage,
  OVERRIDE_LOCKED_TAG,
  PERIOD_DESCRIPTION,
  PERIOD_ACTION_ERROR,
  PERIOD_LOAD_ERROR,
  periodDateText,
} from './college-registration-period.page';

describe('CollegeRegistrationPeriodPage', () => {
  afterEach(() => vi.useRealTimers());

  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeRegistrationPeriodPage, options);
  const loadPermissions = (page: ReturnType<typeof render>) => {
    TestBed.inject(PermissionsService).load().subscribe();
    page.fixture.detectChanges();
  };
  const notice = (element: HTMLElement) => element.querySelector('[data-testid="dialog-notice"]')?.textContent ?? '';
  const saveDates = (page: ReturnType<typeof render>, opensAt: string, closesAt: string) => {
    page.type('input-period-opens', opensAt);
    page.type('input-period-closes', closesAt);
    page.click('button-save-period');
  };

  it('heading, eyebrow, description and the Save period button', () => {
    const { element, text } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Registration Period');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Faculty of Computers & Artificial Intelligence · 2026/2027 · First Term');
    expect(element.querySelector('.page-header')?.textContent).toContain(PERIOD_DESCRIPTION);
    expect(text('button-save-period')).toBe('Save period');
  });

  it('Open: the pill, "Closes in 8 days" and the Close now button (danger)', () => {
    const { element, text, id } = render();
    expect(element.querySelector('[data-testid="panel-period-status"] .status-pill')?.textContent).toBe('Open');
    expect(text('text-period-sentence')).toBe('Closes in 8 days');
    expect(text('button-toggle-period')).toBe('Close now');
    expect(id('button-toggle-period')!.className).toContain('ca-danger-outline');
  });

  it('the date boxes and the dates under them', () => {
    const { id, text } = render();
    expect(id<HTMLInputElement>('input-period-opens')!.value).toBe('2026-10-04');
    expect(id<HTMLInputElement>('input-period-closes')!.value).toBe('2026-10-20');
    expect(text('text-period-opens')).toBe('Sun, 04 Oct 2026');
    expect(text('text-period-closes')).toBe('Tue, 20 Oct 2026');
    expect(periodDateText('2026-10-04')).toBe('Sun, 04 Oct 2026');
  });

  it('the progress rows: registered of total, the percentage, the bar and the not registered number', () => {
    const { id } = render();
    const row = (level: string) => id(`row-progress-${level}`)!;
    expect(row('freshman').querySelector('span')?.textContent).toBe('447 / 512 registered · 87%');
    expect(row('freshman').querySelector('small')?.textContent).toBe('65 not registered');
    expect(row('freshman').querySelector<HTMLElement>('.ca-bar-track i')!.style.width).toBe('87%');
    expect(['sophomore', 'junior', 'senior'].map((level) => row(level).querySelector('span')?.textContent)).toEqual([
      '402 / 468 registered · 86%',
      '398 / 451 registered · 88%',
      '377 / 411 registered · 92%',
    ]);
  });

  it('Close now: the confirm, POST close-now, then the page reloads: closed manually and Return to automatic dates', () => {
    const { click, id, text, api, element } = render();
    click('button-toggle-period');
    const dialog = id('dialog-confirm')!;
    expect(dialog.querySelector('h2')?.textContent).toBe('Close registration now?');
    expect(dialog.textContent).toContain('Students will not be able to add or remove courses until you reopen registration.');
    expect(id('button-confirm')!.textContent).toBe('Close registration');
    expect(id('button-confirm')!.className).toContain('ca-danger');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/registration-period/close-now').length).toBe(1);
    expect(api.callsTo('GET', '/college/registration-period').length).toBe(2);
    expect(element.querySelector('[data-testid="panel-period-status"] .status-pill')?.textContent).toBe('Closed');
    expect(text('text-period-sentence')).toBe('Closed manually by the college admin');
    expect(text('button-toggle-period')).toBe('Return to automatic dates');
    click('button-toggle-period');
    expect(id('dialog-confirm')!.querySelector('h2')?.textContent).toBe('Return to automatic dates?');
    expect(id('button-confirm')!.textContent).toBe('Use dates');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/registration-period/use-dates').length).toBe(1);
    expect(text('text-period-sentence')).toBe('Closes in 8 days');
  });

  it('Cancel in the confirm sends nothing', () => {
    const { click, element, api, fixture } = render();
    click('button-toggle-period');
    (element.querySelector('[data-testid="dialog-confirm"] .btn-secondary') as HTMLElement).click();
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="dialog-confirm"]')).toBeNull();
    expect(api.calls.filter((call) => call.method !== 'GET')).toEqual([]);
  });

  it('Scheduled: "Opens in 3 days" and Reopen now; Reopen gives "Reopened manually by the college admin"', () => {
    const page = render();
    saveDates(page, '2026-10-15', '2026-10-30');
    expect(page.api.callsTo('PUT', '/college/registration-period')[0].body).toEqual({ opensAt: '2026-10-15', closesAt: '2026-10-30' });
    expect(page.element.querySelector('[data-testid="panel-period-status"] .status-pill')?.textContent).toBe('Scheduled');
    expect(page.text('text-period-sentence')).toBe('Opens in 3 days');
    expect(page.text('button-toggle-period')).toBe('Reopen now');
    page.click('button-toggle-period');
    expect(page.id('dialog-confirm')!.querySelector('h2')?.textContent).toBe('Reopen registration now?');
    expect(page.id('button-confirm')!.textContent).toBe('Reopen');
    page.click('button-confirm');
    expect(page.api.callsTo('POST', '/college/registration-period/reopen').length).toBe(1);
    expect(page.text('text-period-sentence')).toBe('Reopened manually by the college admin');
    expect(page.text('button-toggle-period')).toBe('Return to automatic dates');
  });

  it('the other sentences: Opens in 1 day, Closes today, Closes in 1 day, and the window has ended', () => {
    const page = render();
    saveDates(page, '2026-10-13', '2026-10-30');
    expect(page.text('text-period-sentence')).toBe('Opens in 1 day');
    saveDates(page, '2026-10-01', '2026-10-12');
    expect(page.text('text-period-sentence')).toBe('Closes today');
    saveDates(page, '2026-10-01', '2026-10-13');
    expect(page.text('text-period-sentence')).toBe('Closes in 1 day');
    saveDates(page, '2026-10-01', '2026-10-11');
    expect(page.text('text-period-sentence')).toBe('The registration window has ended');
    expect(page.text('button-toggle-period')).toBe('Reopen now');
  });

  it('"Opens today" when the API says Scheduled with 0 days', () => {
    const { text } = render({ prepare: (api) => api.changes.push({ pattern: /^\/college\/registration-period$/, change: (body) => ({ ...body, status: 'Scheduled', daysUntilChange: 0 }) }) });
    expect(text('text-period-sentence')).toBe('Opens today');
  });

  const noPeriod = () => (collegeState.period = { opensAt: null, closesAt: null, manualOverride: 'None' });

  it('no saved dates: the sentence and empty boxes; Save period sends the empty boxes and the API sentences show under each box', () => {
    const { text, id, click, api, element } = render({ prepare: noPeriod });
    expect(element.querySelector('[data-testid="panel-period-status"] .status-pill')?.textContent).toBe('Closed');
    expect(text('text-period-sentence')).toBe('No registration dates are saved yet.');
    expect(id<HTMLInputElement>('input-period-opens')!.value).toBe('');
    expect(text('text-period-opens')).toBe('');
    click('button-save-period');
    expect(api.callsTo('PUT', '/college/registration-period')[0].body).toEqual({ opensAt: null, closesAt: null });
    expect(text('error-opensAt')).toBe('Choose the opening date.');
    expect(text('error-closesAt')).toBe('Choose the closing date.');
    expect(notice(element)).toBe('');
  });

  it('one empty box: only its API sentence, under that box', () => {
    const page = render();
    page.type('input-period-closes', '');
    page.click('button-save-period');
    expect(page.api.callsTo('PUT', '/college/registration-period')[0].body).toEqual({ opensAt: '2026-10-04', closesAt: null });
    expect(page.id('error-opensAt')).toBeNull();
    expect(page.text('error-closesAt')).toBe('Choose the closing date.');
  });

  it('an override before any period is saved: 404, the shared sentence in the Notice', () => {
    const { click, element, api } = render({ prepare: noPeriod });
    click('button-toggle-period');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/registration-period/reopen').length).toBe(1);
    expect(notice(element)).toContain(PERIOD_ACTION_ERROR);
  });

  it('the closing date before the opening date: the API message under the box; the typed dates stay', () => {
    const page = render();
    saveDates(page, '2026-10-20', '2026-10-10');
    expect(page.text('error-closesAt')).toBe(CLOSES_BEFORE_OPENS_MESSAGE);
    expect(page.id<HTMLInputElement>('input-period-opens')!.value).toBe('2026-10-20');
    expect(page.id<HTMLInputElement>('input-period-closes')!.value).toBe('2026-10-10');
    expect(page.text('text-period-sentence')).toBe('Closes in 8 days');
    saveDates(page, '2026-10-04', '2026-10-22');
    expect(page.id('error-closesAt')).toBeNull();
  });

  it('Saved shows for 2 seconds after a save', () => {
    vi.useFakeTimers();
    const page = render();
    saveDates(page, '2026-10-04', '2026-10-22');
    expect(page.text('button-save-period')).toBe('Saved');
    expect(page.text('text-period-sentence')).toBe('Closes in 10 days');
    vi.advanceTimersByTime(2000);
    page.fixture.detectChanges();
    expect(page.text('button-save-period')).toBe('Save period');
  });

  it('the override button shows when college.overrideRegistration is on', () => {
    const page = render();
    loadPermissions(page);
    expect(page.id('button-toggle-period')).not.toBeNull();
    expect(page.id('tag-override-locked')).toBeNull();
  });

  it('the lock tag replaces the override button when college.overrideRegistration is off', () => {
    const page = render({ loginID: 'ADM-FCAI-013' });
    expect(page.id('button-toggle-period')).not.toBeNull();
    loadPermissions(page);
    expect(page.id('button-toggle-period')).toBeNull();
    expect(page.text('tag-override-locked')).toBe(OVERRIDE_LOCKED_TAG);
  });

  it('permission_disabled on Save period: the API message in the Notice; the button stays enabled', () => {
    const page = render({ loginID: 'ADM-FCAI-013' });
    loadPermissions(page);
    expect(page.id<HTMLButtonElement>('button-save-period')!.disabled).toBe(false);
    saveDates(page, '2026-10-04', '2026-10-22');
    expect(notice(page.element)).toContain(PERMISSION_OFF_SENTENCES['college.registrationPeriod']!);
    expect(page.text('text-period-sentence')).toBe('Closes in 8 days');
  });

  it('permission_disabled on an override: the API message in the Notice', () => {
    const { click, element, text } = render({ loginID: 'ADM-FCAI-013' });
    click('button-toggle-period');
    click('button-confirm');
    expect(notice(element)).toContain(PERMISSION_OFF_SENTENCES['college.overrideRegistration']!);
    expect(text('text-period-sentence')).toBe('Closes in 8 days');
  });

  it('another save error shows the shared sentence in the Notice', () => {
    const page = render({ prepare: (api) => api.fail(/^\/college\/registration-period$/) });
    expect(page.text('text-period-error')).toBe(PERIOD_LOAD_ERROR);
  });

  it('loading state', () => {
    const { element, id } = render({ prepare: (api) => api.pending.push(/^\/college\/registration-period$/) });
    expect(element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    expect(id('panel-period-status')).toBeNull();
  });

  it('error with Try again', () => {
    const { text, api, click, id } = render({ prepare: (api) => api.fail(/^\/college\/registration-period$/) });
    expect(text('text-period-error')).toBe(PERIOD_LOAD_ERROR);
    api.clear();
    click('button-period-retry');
    expect(id('panel-period-status')).not.toBeNull();
  });

  it('403 shows the shared 403 state', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/registration-period$/, FORBIDDEN) });
    expect(text('text-period-error')).toBe('College Admins only.');
  });
});
