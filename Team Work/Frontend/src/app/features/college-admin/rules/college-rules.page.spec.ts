import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';

import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { ATTENDANCE_VALUE_MESSAGES, CollegeRulesPage, RULE_MESSAGES, attendanceMessage, RULES_ACTION_ERROR, RULES_CONFIRM_BODY, RULES_DESCRIPTION, RULES_LOAD_ERROR } from './college-rules.page';

describe('CollegeRulesPage', () => {
  afterEach(() => vi.useRealTimers());

  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeRulesPage, options);
  const LEVELS = ['freshman', 'sophomore', 'junior', 'senior'];

  it('heading, eyebrow, description and the three cards in view mode', () => {
    const { element, text, id } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Academic Rules');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Faculty of Computers & Artificial Intelligence · Governance');
    expect(element.querySelector('.page-header')?.textContent).toContain(RULES_DESCRIPTION);
    expect(id('card-progression')!.querySelector('h2')?.textContent).toBe('Earned credits required for each level');
    expect(id('card-load')!.querySelector('h2')?.textContent).toBe('Maximum credit hours by GPA');
    expect(id('card-attendance')!.querySelector('h2')?.textContent).toBe('Attendance thresholds');
    expect(LEVELS.map((level) => text(`text-progression-${level}`))).toEqual(['0+', '30+', '72+', '108+']);
    expect(text('text-progression-graduation')).toBe('132');
    expect([0, 1, 2].map((i) => [text(`text-gpa-range-${i}`), text(`text-load-${i}`)])).toEqual([
      ['GPA 0.00 – 1.99', '12'],
      ['GPA 2.00 – 2.99', '18'],
      ['GPA 3.00 – 4.00', '21'],
    ]);
    expect(text('text-attendance-warning')).toBe('80');
    expect(text('text-attendance-deprivation')).toBe('75');
    expect(['progression', 'load', 'attendance'].map((section) => text(`button-edit-${section}`))).toEqual(['Edit', 'Edit', 'Edit']);
    expect(id('notice-rules-warning')).toBeNull();
  });

  it('Edit: the boxes with the saved values, Freshman fixed at 0; one card at a time', () => {
    const { click, id } = render();
    click('button-edit-progression');
    expect(id('card-progression')!.className).toContain('ca-editing');
    expect(id<HTMLInputElement>('input-progression-freshman')!.disabled).toBe(true);
    expect(id<HTMLInputElement>('input-progression-freshman')!.value).toBe('0');
    expect(['sophomore', 'junior', 'senior', 'graduation'].map((name) => id<HTMLInputElement>(`input-progression-${name}`)!.value)).toEqual(['30', '72', '108', '132']);
    expect(id('button-save-progression')).not.toBeNull();
    expect(id('button-cancel-progression')).not.toBeNull();
    expect(id<HTMLButtonElement>('button-edit-load')!.disabled).toBe(true);
    expect(id<HTMLButtonElement>('button-edit-attendance')!.disabled).toBe(true);
    expect(id('input-load-0')).toBeNull();
  });

  it('Cancel drops the typed values and sends nothing', () => {
    const { click, type, text, api, id } = render();
    click('button-edit-attendance');
    type('input-attendance-warning', '85');
    click('button-cancel-attendance');
    expect(text('text-attendance-warning')).toBe('80');
    expect(id<HTMLButtonElement>('button-edit-load')!.disabled).toBe(false);
    expect(api.callsTo('PUT', '/college/rules')).toEqual([]);
  });

  it('progression invalid: the message, Save disabled; valid again clears it', () => {
    const { click, type, text, id } = render();
    click('button-edit-progression');
    type('input-progression-junior', '20');
    expect(text('notice-rules-warning')).toBe(RULE_MESSAGES.progression);
    expect(id<HTMLButtonElement>('button-save-progression')!.disabled).toBe(true);
    type('input-progression-junior', '');
    expect(text('notice-rules-warning')).toBe(RULE_MESSAGES.progression);
    type('input-progression-junior', '70');
    expect(id('notice-rules-warning')).toBeNull();
    type('input-progression-graduation', '108');
    expect(text('notice-rules-warning')).toBe(RULE_MESSAGES.progression);
  });

  it('credit load invalid: below 3 or above 24', () => {
    const { click, type, text, id } = render();
    click('button-edit-load');
    type('input-load-0', '2');
    expect(text('notice-rules-warning')).toBe(RULE_MESSAGES.load);
    type('input-load-0', '25');
    expect(id<HTMLButtonElement>('button-save-load')!.disabled).toBe(true);
    type('input-load-0', '24');
    expect(id('notice-rules-warning')).toBeNull();
  });

  describe('F9 (A6, #9): the attendance sentence names the real problem', () => {
    const edit = () => {
      const page = render();
      page.click('button-edit-attendance');
      return page;
    };

    it('warning 101: "Enter a warning percent from 0 to 100."; Save is disabled', () => {
      const { type, text, id } = edit();
      type('input-attendance-warning', '101');
      expect(text('notice-rules-warning')).toBe('Enter a warning percent from 0 to 100.');
      expect(id<HTMLButtonElement>('button-save-attendance')!.disabled).toBe(true);
    });

    it('warning empty: the warning sentence, not the deprivation one', () => {
      const { type, text } = edit();
      type('input-attendance-warning', '');
      expect(text('notice-rules-warning')).toBe('Enter a warning percent from 0 to 100.');
      expect(text('notice-rules-warning')).not.toBe(RULE_MESSAGES.attendance);
    });

    it('deprivation 85 with warning 80: the "deprivation below warning" sentence', () => {
      const { type, text } = edit();
      type('input-attendance-warning', '80');
      type('input-attendance-deprivation', '85');
      expect(text('notice-rules-warning')).toBe('The deprivation threshold must be below the warning threshold.');
    });

    it('deprivation empty: a sentence about the deprivation value', () => {
      const { type, text } = edit();
      type('input-attendance-deprivation', '');
      expect(text('notice-rules-warning')).toBe(ATTENDANCE_VALUE_MESSAGES.deprivation);
    });

    it('attendanceMessage: valid values have no message', () => {
      expect(attendanceMessage({ warning: '80', deprivation: '75' })).toBe('');
      expect(attendanceMessage({ warning: '-1', deprivation: '75' })).toBe(ATTENDANCE_VALUE_MESSAGES.warning);
    });
  });

  it('attendance invalid: deprivation not below warning, warning over 100', () => {
    const { click, type, text, id } = render();
    click('button-edit-attendance');
    type('input-attendance-deprivation', '80');
    expect(text('notice-rules-warning')).toBe(RULE_MESSAGES.attendance);
    type('input-attendance-deprivation', '60');
    type('input-attendance-warning', '101');
    expect(text('notice-rules-warning')).toBe(ATTENDANCE_VALUE_MESSAGES.warning);
    type('input-attendance-warning', '80');
    expect(id('notice-rules-warning')).toBeNull();
  });

  it('Save opens the confirm; Cancel there keeps the card in edit mode and sends nothing', () => {
    const { click, id, api, element, fixture } = render();
    click('button-edit-attendance');
    click('button-save-attendance');
    const dialog = id('dialog-confirm')!;
    expect(dialog.querySelector('h2')?.textContent).toBe('Save attendance thresholds?');
    expect(dialog.textContent).toContain(RULES_CONFIRM_BODY);
    expect(id('button-confirm')!.textContent).toBe('Save rules');
    (element.querySelector('[data-testid="dialog-confirm"] .btn-secondary') as HTMLElement).click();
    fixture.detectChanges();
    expect(id('dialog-confirm')).toBeNull();
    expect(id('input-attendance-warning')).not.toBeNull();
    expect(api.callsTo('PUT', '/college/rules')).toEqual([]);
  });

  it('progression: sends only its part; the new values and Saved', () => {
    const { click, type, api, text, id } = render();
    click('button-edit-progression');
    type('input-progression-sophomore', '33');
    type('input-progression-graduation', '140');
    click('button-save-progression');
    expect(id('dialog-confirm')!.querySelector('h2')?.textContent).toBe('Save level progression?');
    click('button-confirm');
    expect(api.callsTo('PUT', '/college/rules')[0].body).toEqual({ levelProgression: { sophomoreCredits: 33, juniorCredits: 72, seniorCredits: 108, graduationCredits: 140 } });
    expect(text('text-progression-sophomore')).toBe('33+');
    expect(text('text-progression-graduation')).toBe('140');
    expect(text('button-edit-progression')).toBe('Saved');
    expect(id('dialog-confirm')).toBeNull();
  });

  it('credit load: sends the three rows by ruleID', () => {
    const { click, type, api, text } = render();
    click('button-edit-load');
    type('input-load-1', '19');
    click('button-save-load');
    expect(api.callsTo('PUT', '/college/rules').length).toBe(0);
    click('button-confirm');
    expect(api.callsTo('PUT', '/college/rules')[0].body).toEqual({ creditLoad: [{ ruleID: 1, maxCreditHours: 12 }, { ruleID: 2, maxCreditHours: 19 }, { ruleID: 3, maxCreditHours: 21 }] });
    expect(text('text-load-1')).toBe('19');
  });

  it('attendance: sends the two percentages; Saved shows for 2.5 seconds', () => {
    vi.useFakeTimers();
    const { click, type, api, text, fixture } = render();
    click('button-edit-attendance');
    type('input-attendance-warning', '85');
    type('input-attendance-deprivation', '70');
    click('button-save-attendance');
    click('button-confirm');
    expect(api.callsTo('PUT', '/college/rules')[0].body).toEqual({ attendance: { warningPercent: 85, deprivationPercent: 70 } });
    expect(text('text-attendance-warning')).toBe('85');
    expect(text('button-edit-attendance')).toBe('Saved');
    vi.advanceTimersByTime(2500);
    fixture.detectChanges();
    expect(text('button-edit-attendance')).toBe('Edit');
  });

  it('a fieldErrors answer shows the message of the part; the card stays in edit mode', () => {
    const { click, type, text, id } = render();
    click('button-edit-load');
    type('input-load-0', '12.5');
    click('button-save-load');
    click('button-confirm');
    expect(text('notice-rules-warning')).toBe(RULE_MESSAGES.load);
    expect(id('input-load-0')).not.toBeNull();
    expect(text('text-load-0')).toBeNull();
  });

  it('permission_disabled: the API message; Edit and Save stay enabled', () => {
    const { click, text, id } = render({ loginID: 'ADM-FCAI-013' });
    expect(id<HTMLButtonElement>('button-edit-attendance')!.disabled).toBe(false);
    click('button-edit-attendance');
    expect(id<HTMLButtonElement>('button-save-attendance')!.disabled).toBe(false);
    click('button-save-attendance');
    click('button-confirm');
    expect(text('notice-rules-warning')).toBe(PERMISSION_OFF_SENTENCES['college.editRules']!);
    expect(id('input-attendance-warning')).not.toBeNull();
  });

  it('another save error shows the shared sentence', () => {
    const page = render();
    page.click('button-edit-attendance');
    page.api.fail(/^\/college\/rules$/);
    page.click('button-save-attendance');
    page.click('button-confirm');
    expect(page.text('notice-rules-warning')).toBe(RULES_ACTION_ERROR);
  });

  it('loading state', () => {
    const { element, id } = render({ prepare: (api) => api.pending.push(/^\/college\/rules$/) });
    expect(element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    expect(id('card-progression')).toBeNull();
  });

  it('error with Try again', () => {
    const { text, api, click, id } = render({ prepare: (api) => api.fail(/^\/college\/rules$/) });
    expect(text('text-rules-error')).toBe(RULES_LOAD_ERROR);
    api.clear();
    click('button-rules-retry');
    expect(id('card-progression')).not.toBeNull();
  });

  it('403 shows the shared 403 state', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/rules$/, FORBIDDEN) });
    expect(text('text-rules-error')).toBe('College Admins only.');
  });
});
