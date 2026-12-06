import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { TermService } from '../../../core/term/term.service';
import { AdvisorDecision, ApiError, PermissionKey, RegistrationView } from '../../../models';
import { sampleView } from './registration.testing';
import { REGISTRATION_LOAD_ERROR, SAVED_TEXT, StudentRegistrationPage } from './student-registration.page';
import { DECISION_APPROVED_TEXT, DECISION_CHANGES_TEXT } from '../registration-form/student-registration-form.page';
import { StudentRegistrationService } from './student-registration.service';

const TAIL = 'You can view courses, but adding, removing and saving are disabled.';

describe('StudentRegistrationPage', () => {
  let views: RegistrationView[];
  let service: {
    get: ReturnType<typeof vi.fn>;
    add: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    changeGroup: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    getRegistrationForm: ReturnType<typeof vi.fn>;
  };

  type AdvisorAnswer = { decision: AdvisorDecision | null; advisorNote: string | null };

  function render(options: { views?: RegistrationView[]; permissionOff?: boolean; loadFails?: boolean; forms?: AdvisorAnswer[]; formFails?: boolean } = {}) {
    const forms = options.forms ?? [{ decision: null, advisorNote: null }];
    let formIndex = 0;
    views = options.views ?? [sampleView()];
    let index = 0;
    service = {
      get: vi.fn((): Observable<RegistrationView> => {
        if (options.loadFails) return throwError(() => ({ status: 500, code: 'unexpected_response', message: 'x' }));
        return of(structuredClone(views[Math.min(index++, views.length - 1)]));
      }),
      add: vi.fn(() => of(undefined)),
      remove: vi.fn(() => of(undefined)),
      changeGroup: vi.fn(() => of(undefined)),
      save: vi.fn(() => of({ savedAt: '2026-10-12T09:14:00Z', decision: 'AwaitingSignature' })),
      getRegistrationForm: vi.fn((): Observable<AdvisorAnswer> => {
        if (options.formFails) return throwError(() => ({ status: 500, code: 'unexpected_response', message: 'x' }));
        return of({ ...forms[Math.min(formIndex++, forms.length - 1)] });
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StudentRegistrationService, useValue: service },
        { provide: TermService, useValue: { current: () => of({ termID: 1, academicYear: '2026/2027', termName: 'First' }) } },
        { provide: PermissionsService, useValue: { can: (key: PermissionKey) => !(options.permissionOff && key === 'student.registerCourses') } },
      ],
    });
    const fixture = TestBed.createComponent(StudentRegistrationPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const id = <T extends Element = HTMLElement>(testId: string) => q<T>(`[data-testid="${testId}"]`);
    const text = (testId: string) => id(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    const click = (testId: string) => {
      id(testId)!.click();
      fixture.detectChanges();
    };
    const choose = (testId: string, value: number) => {
      const select = id<HTMLSelectElement>(testId)!;
      select.value = String(value);
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    return { fixture, element, q, id, text, click, choose };
  }

  function withStatus(status: RegistrationView['status']): RegistrationView {
    return { ...sampleView(), status };
  }

  it('shows the heading, the term eyebrow and the student info strip', () => {
    const { q, element } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(q('.page-header h1')?.textContent).toBe('Course Registration');
    expect(q('.page-description')?.textContent).toBe('Choose course groups and check your weekly timetable before saving.');
    const info = [...element.querySelectorAll('.student-info-strip .detail-item')].map((item) => item.textContent);
    expect(info).toEqual(['Student NameMariam Khaled Hassan', 'Student IDST-2021-0842', 'LevelJunior', 'DepartmentInformation Systems', 'Academic AdvisorDr. Amr Nassar', 'Cumulative GPA3.47']);
  });

  it('D38: the eyebrow and the save row have no sample text', () => {
    const { q } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(q('.registration-save-row .muted-cell')?.textContent).toBe('');
  });

  it('shows "General Division" and "—" for a student with no department, advisor or GPA', () => {
    const view = { ...sampleView(), level: 'Freshman' as const, cumulativeGPA: null, advisor: null, student: { loginID: 'ST-2026-0113', nameEn: 'Hassan Tarek Amin', departmentName: null } };
    const { element } = render({ views: [view] });
    const info = [...element.querySelectorAll('.student-info-strip .detail-item strong')].map((item) => item.textContent);
    expect(info).toEqual(['Hassan Tarek Amin', 'ST-2026-0113', 'Freshman', 'General Division', '—', '—']);
  });

  describe('level tabs', () => {
    it('opens on the student level, marks it Current and locks the higher levels', () => {
      const { id } = render();
      const junior = id<HTMLButtonElement>('tab-level-junior')!;
      expect(junior.classList).toContain('active');
      expect(junior.getAttribute('aria-selected')).toBe('true');
      expect(junior.querySelector('small')?.textContent).toBe('Current');
      const senior = id<HTMLButtonElement>('tab-level-senior')!;
      expect(senior.disabled).toBe(true);
      expect(senior.classList).toContain('locked');
      expect(senior.querySelector('svg')).not.toBeNull();
      expect(id<HTMLButtonElement>('tab-level-sophomore')!.disabled).toBe(false);
    });

    it('a previous level shows its courses with the note', () => {
      const { click, text, element } = render();
      click('tab-level-sophomore');
      expect(text('text-previous-level')).toBe('2 outstanding courses are shown for this previous level.');
      expect([...element.querySelectorAll('tbody tr td:nth-child(2)')].map((cell) => cell.textContent)).toEqual(['MTH 220', 'STA 201']);
      expect(element.querySelector('tbody tr:first-child td:nth-child(4)')?.textContent).toBe('1');
    });

    it('a level with no courses shows the completed message', () => {
      const { click, text, id } = render();
      click('tab-level-freshman');
      expect(text('completed-level-message')).toBe('All courses in this level are completed.');
      expect(id('registration-table-panel')).toBeNull();
    });
  });

  describe('table', () => {
    it('shows the credit counter and the allowed hours', () => {
      const { text } = render();
      expect(text('text-credit-count')).toBe('3 courses · 9 / 21 credit hours');
      expect(text('text-allowed-hours')).toBe('Allowed: 21 credit hours · GPA 3.00 and above');
    });

    it('shows the lecture, the group select, the seats and the action of each course', () => {
      const { element, id, text } = render();
      const first = element.querySelector('tbody tr')!;
      expect(first.classList).toContain('student-course-selected');
      expect(first.querySelector('.student-lecture-cell')?.textContent).toBe('Sun · 09:00–12:00');
      const select = id<HTMLSelectElement>('select-group-IS-301')!;
      expect([...select.options].map((option) => option.textContent)).toEqual(['Section 1 · Tue 13:00–15:00', 'Section 2 · Thu 13:00–15:00']);
      expect(select.value).toBe('3012');
      expect(first.querySelector('.seats-left')?.textContent).toBe('7 seats left');
      expect(text('button-remove-IS-301')).toBe('Remove');
      expect(text('button-add-AI-220')).toBe('Add');
    });

    it('disables a full group and shows "Full" when the selected group has no seats', () => {
      const view = sampleView();
      view.available[0].groups[1].seatsLeft = 0;
      const { id, element } = render({ views: [view] });
      expect([...id<HTMLSelectElement>('select-group-IS-301')!.options].map((option) => option.disabled)).toEqual([true, true]);
      expect(element.querySelector('tbody tr:first-child .status-pill.status-danger')?.textContent).toBe('Full');
    });

    it('shows "—" for a course without groups', () => {
      const { click, element } = render();
      click('tab-level-sophomore');
      const sta = element.querySelectorAll('tbody tr')[1];
      expect(sta.querySelector('select')).toBeNull();
      expect([...sta.querySelectorAll('.muted-cell')].map((cell) => cell.textContent)).toEqual(['—', '—']);
    });
  });

  describe('closed notice (D3, D7)', () => {
    it('is absent while open, and Add/Remove are enabled', () => {
      const { id } = render();
      expect(id('notice-registration-closed')).toBeNull();
      expect(id<HTMLButtonElement>('button-add-AI-220')!.disabled).toBe(false);
    });

    it.each([
      ['permission off', { permissionOff: true }, `Course registration is turned off by the University Admin. ${TAIL}`],
      ['Scheduled', { views: [withStatus('Scheduled')] }, `Registration is scheduled · Opens on 4 Oct 2026. ${TAIL}`],
      ['Closed', { views: [withStatus('Closed')] }, `Registration is closed. ${TAIL}`],
    ])('%s: shows the notice and disables Add, Remove and Save', (_name, options, expected) => {
      const { text, id } = render(options);
      expect(text('notice-registration-closed')).toBe(expected);
      expect(id<HTMLButtonElement>('button-add-AI-220')!.disabled).toBe(true);
      expect(id<HTMLButtonElement>('button-remove-IS-301')!.disabled).toBe(true);
      expect(id<HTMLButtonElement>('button-save-registration')!.disabled).toBe(true);
    });

    it('F2.6 (B2): Closed with null dates prints no "null" and no "Invalid Date"', () => {
      const { text, element } = render({ views: [{ ...withStatus('Closed'), opensAt: null, closesAt: null }] });
      expect(text('notice-registration-closed')).toBe(`Registration is closed. ${TAIL}`);
      expect(element.textContent).not.toContain('null');
      expect(element.textContent).not.toContain('Invalid Date');
    });

    it.each([
      ['permission off', { permissionOff: true }],
      ['Scheduled', { views: [withStatus('Scheduled')] }],
      ['Closed', { views: [withStatus('Closed')] }],
    ])('F10.2 A1: %s disables every group select', (_name, options) => {
      const { element } = render(options);
      const selects = [...element.querySelectorAll<HTMLSelectElement>('.student-group-select')];
      expect(selects.length).toBeGreaterThan(0);
      expect(selects.every((select) => select.disabled)).toBe(true);
    });

    it('F10.2 A1: open keeps every group select enabled', () => {
      const { element } = render();
      const selects = [...element.querySelectorAll<HTMLSelectElement>('.student-group-select')];
      expect(selects.length).toBeGreaterThan(0);
      expect(selects.some((select) => select.disabled)).toBe(false);
    });

    it('F10.2 A1: a change event on a locked select opens no conflict, no preview and sends nothing', () => {
      const { choose, id, element } = render({ views: [withStatus('Closed')] });
      const before = element.querySelectorAll('.student-timetable-event').length;
      choose('select-group-IS-330', 3302);
      choose('select-group-IS-301', 3011);
      expect(service.changeGroup).not.toHaveBeenCalled();
      expect(service.add).not.toHaveBeenCalled();
      expect(element.querySelector('app-conflict-dialog')).toBeNull();
      expect(element.querySelectorAll('.student-timetable-event').length).toBe(before);
      expect(id('notice-registration-conflict')).toBeNull();
    });

    it('does not send a group change of a registered course while closed', () => {
      const { choose, id } = render({ views: [withStatus('Closed')] });
      choose('select-group-IS-320', 3202);
      expect(service.changeGroup).not.toHaveBeenCalled();
      expect(id<HTMLSelectElement>('select-group-IS-320')!.value).toBe('3201');
    });
  });

  describe('Add (D35, D36)', () => {
    it('sends the course and its group, then rebuilds the page from the API', () => {
      const after = sampleView({ 301: [1, 3012], 315: [2, 3151], 320: [3, 3201], 330: [4, 3301] });
      const { click, id, text } = render({ views: [sampleView(), after] });
      click('button-add-IS-330');
      expect(service.add).toHaveBeenCalledWith(330, 3301);
      expect(service.get).toHaveBeenCalledTimes(2);
      expect(id('button-remove-IS-330')).not.toBeNull();
      expect(text('text-credit-count')).toBe('4 courses · 12 / 21 credit hours');
    });

    it('F2.6 (B1): no GPA yet: the counter and the dialog show bandLabel exactly as sent', () => {
      const view = { ...sampleView(), cumulativeGPA: null, totalRegisteredHours: 18, creditLimit: { max: 18, bandLabel: 'GPA 2.00–2.99' } };
      const { click, text } = render({ views: [view] });
      expect(text('text-allowed-hours')).toBe('Allowed: 18 credit hours · GPA 2.00–2.99');
      click('button-add-IS-330');
      expect(text('dialog-credit-limit')).toContain('Your maximum is 18 credit hours per term (GPA 2.00–2.99).');
    });

    it('F2.6 (B1): a server credit_limit_exceeded shows bandLabel as sent', () => {
      const view = { ...sampleView(), cumulativeGPA: null, creditLimit: { max: 18, bandLabel: 'GPA 2.00–2.99' } };
      const { click, text } = render({ views: [view] });
      service.add.mockReturnValue(throwError(() => ({ status: 409, code: 'credit_limit_exceeded', message: 'Limit', details: { maxHours: 18 } })));
      click('button-add-IS-330');
      expect(text('dialog-credit-limit')).toContain('(GPA 2.00–2.99)');
    });

    it('opens the limit dialog and sends nothing when the course passes the limit', () => {
      const view = { ...sampleView(), totalRegisteredHours: 21 };
      const { click, text, id, fixture } = render({ views: [view] });
      click('button-add-IS-330');
      expect(service.add).not.toHaveBeenCalled();
      expect(text('dialog-credit-limit')).toContain('Credit hour limit reached');
      expect(text('dialog-credit-limit')).toContain('Your maximum is 21 credit hours per term (GPA 3.00 and above). Remove a course first, then add this course again.');
      (fixture.nativeElement.querySelector('.student-dialog-backdrop') as HTMLElement).dispatchEvent(new MouseEvent('mousedown'));
      fixture.detectChanges();
      expect(id('dialog-credit-limit')).toBeNull();
    });

    it('opens the conflict dialog, highlights the timetable and sends nothing on a local overlap', () => {
      const { click, text, element, id } = render();
      click('button-add-AI-220');
      expect(service.add).not.toHaveBeenCalled();
      expect(text('dialog-time-conflict')).toContain('Database Systems (IS 301) overlaps Applied Machine Learning (AI 220) on Thursday, 13:00–15:00. Choose another group before adding the course.');
      expect(element.querySelectorAll('.student-timetable-event.event-conflict').length).toBe(2);
      click('button-conflict-ok');
      expect(id('dialog-time-conflict')).toBeNull();
      expect(element.querySelectorAll('.student-timetable-event.event-conflict').length).toBe(0);
    });

    it('a server time_conflict opens the dialog with the names from the list', () => {
      const conflict: ApiError = { status: 409, code: 'time_conflict', message: 'Conflict', conflicts: [{ type: 'time', first: 'IS 330', second: 'IS 301', day: 'Thu', from: '13:00:00', to: '15:00:00' }] };
      const { click, text } = render();
      service.add.mockReturnValue(throwError(() => conflict));
      click('button-add-IS-330');
      expect(text('dialog-time-conflict')).toContain('Business Intelligence (IS 330) overlaps Database Systems (IS 301) on Thursday, 13:00–15:00.');
    });

    it('a server credit_limit_exceeded opens the limit dialog with maxHours', () => {
      const { click, text } = render();
      service.add.mockReturnValue(throwError(() => ({ status: 409, code: 'credit_limit_exceeded', message: 'Limit', details: { currentHours: 9, courseHours: 3, maxHours: 12 } })));
      click('button-add-IS-330');
      expect(text('dialog-credit-limit')).toContain('Your maximum is 12 credit hours per term');
    });

    it.each([
      ['group_full', 'Message of group_full'],
      ['already_registered', 'Message of already_registered'],
      ['registration_closed', 'Message of registration_closed'],
      ['permission_disabled', 'Course registration is turned off by the University Admin.'],
    ])('a server %s reloads and shows its sentence until the next action', (code, shown) => {
      const { click, text, id } = render();
      service.add.mockReturnValue(throwError(() => ({ status: code.startsWith('reg') || code.startsWith('perm') ? 403 : 409, code, message: `Message of ${code}` })));
      click('button-add-IS-330');
      expect(text('notice-registration-action')).toBe(shown);
      expect(service.get).toHaveBeenCalledTimes(2);
      service.add.mockReturnValue(of(undefined));
      click('button-add-IS-330');
      expect(id('notice-registration-action')).toBeNull();
    });
  });

  it('Remove sends the enrollment and reloads', () => {
    const after = sampleView({ 315: [2, 3151], 320: [3, 3201] });
    const { click, id } = render({ views: [sampleView(), after] });
    click('button-remove-IS-301');
    expect(service.remove).toHaveBeenCalledWith(1);
    expect(id('button-add-IS-301')).not.toBeNull();
  });

  it('F2.6 (B4): a 409 on Remove shows the API message and keeps the course in the list', () => {
    const { click, id, text } = render();
    service.remove.mockReturnValue(throwError(() => ({ status: 409, code: 'conflict', message: 'This course already has attendance or exam records and cannot be removed.' })));
    click('button-remove-IS-301');
    expect(text('notice-registration-action')).toBe('This course already has attendance or exam records and cannot be removed.');
    expect(service.get).toHaveBeenCalledTimes(2);
    expect(id('button-remove-IS-301')).not.toBeNull();
  });

  describe('group change', () => {
    it('a registered course sends the new group and reloads', () => {
      const after = sampleView({ 301: [1, 3012], 315: [2, 3151], 320: [3, 3202] });
      const { choose, id } = render({ views: [sampleView(), after] });
      choose('select-group-IS-320', 3202);
      expect(service.changeGroup).toHaveBeenCalledWith(3, 3202);
      expect(service.get).toHaveBeenCalledTimes(2);
      expect(id<HTMLSelectElement>('select-group-IS-320')!.value).toBe('3202');
    });

    it('F3.2b: a group change does not save, shows no saved message and keeps the page state', () => {
      const after = sampleView({ 301: [1, 3012], 315: [2, 3151], 320: [3, 3202] });
      const { choose, id, text, fixture } = render({ views: [sampleView(), after] });
      choose('select-group-AI-220', 2202);
      choose('select-group-IS-320', 3202);
      fixture.detectChanges();
      expect(service.changeGroup).toHaveBeenCalledWith(3, 3202);
      expect(service.get).toHaveBeenCalledTimes(2);
      expect(service.save).not.toHaveBeenCalled();
      expect(id('notice-registration-saved')).toBeNull();
      expect(text('button-save-registration')).toBe('Save Registration');
      expect(id<HTMLSelectElement>('select-group-AI-220')!.value).toBe('2202');
    });

    it('F3.2b: a group change after a save clears the saved message without a new save', () => {
      const after = sampleView({ 301: [1, 3012], 315: [2, 3151], 320: [3, 3202] });
      const { choose, click, id, text, fixture } = render({ views: [sampleView(), after] });
      click('button-save-registration');
      expect(id('notice-registration-saved')).not.toBeNull();
      choose('select-group-IS-320', 3202);
      fixture.detectChanges();
      expect(service.save).toHaveBeenCalledTimes(1);
      expect(id('notice-registration-saved')).toBeNull();
      expect(text('button-save-registration')).toBe('Save Registration');
    });

    it('a registered course with an overlapping group opens the dialog and keeps the old group', () => {
      const { choose, id } = render();
      choose('select-group-IS-301', 3011);
      expect(service.changeGroup).not.toHaveBeenCalled();
      expect(id('dialog-time-conflict')).not.toBeNull();
      expect(id<HTMLSelectElement>('select-group-IS-301')!.value).toBe('3012');
    });

    it('a course that is not registered only previews it in the timetable', () => {
      const { choose, element } = render();
      choose('select-group-AI-220', 2202);
      expect(service.changeGroup).not.toHaveBeenCalled();
      const codes = [...element.querySelectorAll('.student-timetable-event .student-code')].map((item) => item.textContent);
      expect(codes).toContain('AI 220');
    });

    it('keeps the choice of a course that is not registered after a reload', () => {
      const { choose, click, id } = render();
      choose('select-group-AI-220', 2202);
      click('button-remove-IS-301');
      expect(id<HTMLSelectElement>('select-group-AI-220')!.value).toBe('2202');
    });
  });

  describe('Save', () => {
    it('is enabled with registered courses and no problem', () => {
      expect(render().id<HTMLButtonElement>('button-save-registration')!.disabled).toBe(false);
    });

    it('is disabled over the limit', () => {
      const { id } = render({ views: [{ ...sampleView(), totalRegisteredHours: 24 }] });
      expect(id<HTMLButtonElement>('button-save-registration')!.disabled).toBe(true);
    });

    it('is disabled with a conflict among the registered courses, with the warning', () => {
      const { id, text } = render({ views: [sampleView({ 301: [1, 3012], 220: [2, 2201] })] });
      expect(id<HTMLButtonElement>('button-save-registration')!.disabled).toBe(true);
      expect(text('notice-registration-conflict')).toBe('A schedule conflict must be resolved before saving.');
    });

    it('is disabled with no registered course', () => {
      const { id } = render({ views: [sampleView({})] });
      expect(id<HTMLButtonElement>('button-save-registration')!.disabled).toBe(true);
    });

    it('saves, shows the saved notice and opens the Registration form', () => {
      const { click, text, fixture } = render();
      const router = TestBed.inject(Router);
      const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      click('button-save-registration');
      expect(service.save).toHaveBeenCalled();
      expect(text('button-save-registration')).toBe('Registration saved');
      expect(text('notice-registration-saved')).toContain(SAVED_TEXT);
      click('button-open-registration-form');
      expect(navigate).toHaveBeenCalledWith('/student/registration-form');
      fixture.destroy();
    });

    it('D38: the saved notice says only "Registration saved."', () => {
      const { click, text } = render();
      click('button-save-registration');
      expect(text('notice-registration-saved')).toBe(`${SAVED_TEXT}Open Registration Form`);
    });

    it('the label returns to "Save Registration" after the next change', () => {
      const { click, text } = render();
      click('button-save-registration');
      click('button-remove-IS-301');
      expect(text('button-save-registration')).toBe('Save Registration');
    });
  });

  describe('F10.2 A2: advisor decision', () => {
    it('Approved shows the approved notice under the heading', () => {
      const { text, id } = render({ forms: [{ decision: 'Approved', advisorNote: null }] });
      expect(text('notice-advisor-approved')).toBe(DECISION_APPROVED_TEXT);
      expect(id('notice-advisor-changes')).toBeNull();
      expect(id('notice-advisor-approved')!.previousElementSibling?.tagName.toLowerCase()).toBe('app-page-heading');
    });

    it('ChangesRequested shows the changes notice with the note', () => {
      const { text, id } = render({ forms: [{ decision: 'ChangesRequested', advisorNote: 'Register CS 101 again.' }] });
      expect(text('notice-advisor-changes')).toBe(`${DECISION_CHANGES_TEXT}Register CS 101 again.`);
      expect(text('text-advisor-note')).toBe('Register CS 101 again.');
      expect(id('notice-advisor-approved')).toBeNull();
    });

    it('ChangesRequested without a note shows only the sentence', () => {
      const { text, id } = render({ forms: [{ decision: 'ChangesRequested', advisorNote: null }] });
      expect(text('notice-advisor-changes')).toBe(DECISION_CHANGES_TEXT);
      expect(id('text-advisor-note')).toBeNull();
    });

    it.each([['AwaitingSignature' as const], [null]])('%s shows no advisor notice', (decision) => {
      const { id } = render({ forms: [{ decision, advisorNote: 'x' }] });
      expect(id('notice-advisor-approved')).toBeNull();
      expect(id('notice-advisor-changes')).toBeNull();
    });

    it('a failing form call keeps the page as today with no notice and no error', () => {
      const { id, text } = render({ formFails: true });
      expect(id('notice-advisor-approved')).toBeNull();
      expect(id('notice-advisor-changes')).toBeNull();
      expect(id('text-registration-error')).toBeNull();
      expect(id('notice-registration-action')).toBeNull();
      expect(text('text-credit-count')).toBe('3 courses · 9 / 21 credit hours');
    });

    it('reloads the form after Save, so a cleared note disappears', () => {
      const { click, id } = render({ forms: [{ decision: 'ChangesRequested', advisorNote: 'Fix it.' }, { decision: 'AwaitingSignature', advisorNote: null }] });
      expect(id('notice-advisor-changes')).not.toBeNull();
      click('button-save-registration');
      expect(service.getRegistrationForm).toHaveBeenCalledTimes(2);
      expect(id('notice-advisor-changes')).toBeNull();
    });

    it('reloads the form when the page reloads its data', () => {
      const { click } = render();
      click('button-remove-IS-301');
      expect(service.getRegistrationForm).toHaveBeenCalledTimes(2);
    });
  });

  it('shows the load error with a retry button', () => {
    const { text, id } = render({ loadFails: true });
    expect(text('text-registration-error')).toBe(REGISTRATION_LOAD_ERROR);
    expect(id('button-registration-retry')).not.toBeNull();
  });
});
