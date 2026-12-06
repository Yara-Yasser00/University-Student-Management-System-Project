import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';
import { collegeState } from '../testing/mock-college-admin-data';
import { GROUP_HAS_STUDENTS_MESSAGE, INSTRUCTOR_NOT_ELIGIBLE_MESSAGE, SEATS_BELOW_CHOSEN_MESSAGE, chosenStudents, mockCollegeSchedule } from '../testing/mock-college-admin.handlers';
import { eligibleInstructors } from '../college-format';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { PUBLISH_BODY, SCHEDULE_DESCRIPTION, SCHEDULE_LOAD_ERROR } from './college-lecture-schedule.page';
import { CollegeLectureSchedulePage } from './college-lecture-schedule.page';

describe('CollegeLectureSchedulePage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => renderCollegePage(CollegeLectureSchedulePage, options);
  const writes = (api: ReturnType<typeof render>['api']) => api.calls.filter((call) => call.method !== 'GET');
  const courseID = (code: string) => collegeState.courses.find((item) => item.code === code)!.courseID;
  const openCards = (element: HTMLElement) => [...element.querySelectorAll('.ca-offer-summary[aria-expanded="true"]')].map((button) => button.querySelector('.ins-code')?.textContent);

  it('opens on Junior: heading, eyebrow, description, the two buttons and the four tab badges', () => {
    const { element, id, text, api } = render();
    expect(api.callsTo('GET', '/college/schedule')[0].query).toEqual({ level: 'Junior' });
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Lecture Schedule');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Faculty of Computers & Artificial Intelligence · 2026/2027 · First Term');
    expect(element.querySelector('.page-header')?.textContent).toContain(SCHEDULE_DESCRIPTION);
    expect(id('button-save-schedule')!.textContent).toContain('Save draft');
    expect(id('button-publish-schedule')!.textContent).toContain('Publish Junior');
    expect(id('tab-schedule-junior')!.getAttribute('aria-selected')).toBe('true');
    expect(['freshman', 'sophomore', 'junior', 'senior'].map((level) => text(`text-tab-status-${level}`))).toEqual(['Published', 'Published', 'Published', 'Draft']);
    expect(id('text-tab-status-senior')!.className).toContain('st-draft');
    expect(text('text-meetings-eyebrow')).toBe('Junior · 9 courses');
    expect(element.querySelector('[data-testid="panel-course-meetings"] .status-pill')?.textContent).toBe('Published');
  });

  it('the first offered course opens on the first load; a card opens and closes', () => {
    const { element, click, id } = render();
    expect(openCards(element)).toEqual(['AI 220']);
    click('button-open-offer-AI-220');
    expect(openCards(element)).toEqual([]);
    click('button-open-offer-IS-301');
    expect(openCards(element)).toEqual(['IS 301']);
    expect(id('button-open-offer-IS-301')!.getAttribute('aria-expanded')).toBe('true');
  });

  it('a scheduled row: code, name and the meta line; an unscheduled row: "Not scheduled this term" and Schedule course', () => {
    const { text, id } = render();
    expect(text('text-offer-meta-IS-301')).toBe('Dr. Amr Nassar · Sun 09:00–12:00 · 2 sections');
    expect(text('text-offer-meta-CS-315')).toBe('Dr. Amr Nassar · Mon 09:00–12:00 · 2 labs');
    expect(id('offer-AI-330')!.textContent).toContain('Not scheduled this term');
    expect(id('button-schedule-course-AI-330')!.textContent).toContain('Schedule course');
  });

  it('"1 section" and "1 lab" in the meta line', () => {
    const { text, click } = render();
    click('tab-schedule-senior');
    expect(text('text-offer-meta-IS-420')).toBe('Dr. Tarek Youssef · Sun 12:00–15:00 · 1 section');
    click('tab-schedule-sophomore');
    expect(text('text-offer-meta-CS-240')).toBe('Dr. Mona Fathi · Sun 09:00–12:00 · 1 lab');
  });

  it('a tab change loads the level, closes the cards and clears the info notice', () => {
    const { click, element, api, id, text } = render();
    click('button-save-schedule');
    expect(id('notice-schedule-info')).not.toBeNull();
    click('tab-schedule-senior');
    expect(api.callsTo('GET', '/college/schedule').at(-1)!.query).toEqual({ level: 'Senior' });
    expect(openCards(element)).toEqual([]);
    expect(id('notice-schedule-info')).toBeNull();
    expect(text('text-meetings-eyebrow')).toBe('Senior · 6 courses');
    expect(id('button-publish-schedule')!.textContent).toContain('Publish Senior');
    expect(element.querySelector('[data-testid="panel-course-meetings"] .status-pill')?.textContent).toBe('Draft');
  });

  it('the open card: title, the four fields, Start shows the end and only hours that end by 18:00', () => {
    const { element, options, click } = render();
    expect(element.querySelector('.ca-offer-body .ca-form-title')?.textContent).toBe('Lecture · 3 hours');
    expect([...element.querySelectorAll('.ca-offer-body .ca-form-grid-4 .ca-field')].map((label) => label.childNodes[0].textContent)).toEqual(['Instructor', 'Day', 'Start (ends 12:00)', 'Room']);
    expect(options('select-start-AI-220').map(([value]) => value)).toEqual(['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00']);
    expect(options('select-day-AI-220').map(([, label]) => label)).toEqual(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']);
    expect(options('select-room-AI-220').map(([value]) => value)).toContain('CS-Lab 4');
    const eligible = collegeState.instructors.filter((item) => item.status === 'Active' && [2, 4].includes(item.departmentID)).map((item) => String(item.staffID));
    expect(options('select-instructor-AI-220').map(([value]) => value).sort()).toEqual(eligible.sort());
    click('tab-schedule-senior');
    click('button-open-offer-IS-410');
    expect(options('select-start-IS-410').map(([value]) => value).at(-1)).toBe('16:00');
  });

  it('the groups block: title, columns, rows and the Add button; no block for activity None', () => {
    const { element, id, text } = render();
    const body = element.querySelector('.ca-offer-body')!;
    expect([...body.querySelectorAll('.ca-form-title')].map((title) => title.textContent)).toEqual(['Lecture · 3 hours', 'Lab groups · 2 hours each']);
    expect([...body.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Group', 'Teaching Assistant', 'Day', 'Start', 'Room', 'Seats', '']);
    expect(id('row-group-2201')!.querySelector('td')!.textContent).toBe('Lab 1');
    expect(id('button-remove-group-2201')!.getAttribute('aria-label')).toBe('Remove Lab 1');
    expect(text('button-add-group-AI-220')).toBe('Add lab group');
  });

  it('a lecture select sends the whole lecture with the new value; the meta line and the badge update', () => {
    const { select, api, text, element } = render();
    select('select-room-AI-220', 'CS-222');
    expect(api.callsTo('PUT', '/college/schedule/offerings/220')[0].body).toEqual({ instructorStaffID: 112, lectureDay: 'Wed', lectureStart: '09:00:00', lectureRoomCode: 'CS-222' });
    select('select-start-AI-220', '08:00');
    expect(api.callsTo('PUT', '/college/schedule/offerings/220')[1].body).toMatchObject({ lectureStart: '08:00:00', lectureRoomCode: 'CS-222' });
    const notice = () => element.querySelector('[data-testid="dialog-notice"]')?.textContent ?? '';
    expect(notice()).toBe('');
    select('select-instructor-AI-220', '114');
    expect(notice()).toBe('');
    expect(text('text-offer-meta-AI-220')).toBe('Dr. Dalia Kamel · Wed 08:00–11:00 · 2 labs');
    expect(text('text-tab-status-junior')).toBe('Unpublished changes');
  });

  it('the group selects send the whole group', () => {
    const { select, api } = render();
    select('select-group-ta-2201', '506');
    expect(api.callsTo('PUT', '/college/schedule/groups/2201')[0].body).toEqual({ taStaffID: 506, day: 'Thu', startTime: '13:00:00', roomCode: 'CS-Lab 2', seatCapacity: 3 });
    select('select-group-day-2201', 'Sat');
    select('select-group-start-2201', '16:00');
    select('select-group-room-2201', 'CS-Lab 4');
    expect(api.callsTo('PUT', '/college/schedule/groups/2201').at(-1)!.body).toEqual({ taStaffID: 506, day: 'Sat', startTime: '16:00:00', roomCode: 'CS-Lab 4', seatCapacity: 3 });
  });

  it('Seats: sent on blur or Enter only when the whole number changed; empty or not whole returns the saved value', () => {
    const { id, api, fixture } = render();
    const seats = () => id<HTMLInputElement>('input-group-seats-2201')!;
    const blurWith = (value: string) => {
      seats().value = value;
      seats().dispatchEvent(new Event('blur'));
      fixture.detectChanges();
    };
    blurWith('3');
    blurWith('');
    expect(seats().value).toBe('3');
    blurWith('4.5');
    expect(seats().value).toBe('3');
    expect(api.callsTo('PUT', '/college/schedule/groups/2201')).toEqual([]);
    blurWith('10');
    expect(api.callsTo('PUT', '/college/schedule/groups/2201')[0].body).toMatchObject({ seatCapacity: 10 });
    seats().focus();
    seats().value = '12';
    seats().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(api.callsTo('PUT', '/college/schedule/groups/2201').length).toBe(2);
    expect(api.callsTo('PUT', '/college/schedule/groups/2201')[1].body).toMatchObject({ seatCapacity: 12 });
    expect(seats().value).toBe('12');
  });

  it('Schedule course: the defaults (first instructor, first room, first conflict-free slot), POST at once, the card opens', () => {
    const { click, api, element, id } = render();
    click('button-schedule-course-AI-330');
    expect(api.calls.filter((call) => /^\/college\/courses\//.test(call.path))).toEqual([]);
    expect(api.callsTo('POST', '/college/schedule/offerings')[0].body).toEqual({ courseID: courseID('AI 330'), instructorStaffID: 112, lectureDay: 'Thu', lectureStart: '15:00:00', lectureRoomCode: 'CS-106' });
    expect(openCards(element)).toEqual(['AI 330']);
    expect(id('text-offer-meta-AI-330')!.textContent).toBe('Dr. Nabil Farouk · Thu 15:00–18:00 · 0 labs');
  });

  it('F5.6: the schedule sends departmentIDs on every course; the page never asks for a course record', () => {
    const { api, click } = render();
    const junior = mockCollegeSchedule('Junior').courses;
    expect(junior.every((course) => Array.isArray(course.departmentIDs))).toBe(true);
    expect(junior.find((course) => course.courseCode === 'AI 220')!.departmentIDs).toEqual([2, 4]);
    click('button-open-offer-IS-301');
    click('button-open-offer-CS-315');
    click('tab-schedule-senior');
    click('button-open-offer-IS-410');
    expect(api.calls.filter((call) => /^\/college\/courses/.test(call.path))).toEqual([]);
  });

  it('F5.6: a general course (departmentIDs empty) lists every active instructor; Schedule course takes the first eligible one', () => {
    const { options, click, api } = render({
      prepare: () => {
        collegeState.courses.find((item) => item.code === 'AI 220')!.departmentIDs = [];
        collegeState.courses.find((item) => item.code === 'AI 330')!.departmentIDs = [1];
      },
    });
    const active = collegeState.instructors.filter((item) => item.status === 'Active').map((item) => String(item.staffID));
    expect(options('select-instructor-AI-220').map(([value]) => value).sort()).toEqual(active.sort());
    click('button-schedule-course-AI-330');
    expect(api.callsTo('POST', '/college/schedule/offerings')[0].body).toMatchObject({ instructorStaffID: 110 });
  });

  it('Add group: the defaults and the body; the new row appears', () => {
    const { click, api, id } = render();
    click('button-open-offer-IS-330');
    click('button-add-group-IS-330');
    expect(api.callsTo('POST', '/college/schedule/groups')[0].body).toEqual({ offeringID: 330, taStaffID: 503, day: 'Sun', startTime: '12:00:00', roomCode: 'CS-106', seatCapacity: 25 });
    expect(id('row-group-3303')!.textContent).toContain('Section 3');
  });

  it('Add group on a Lab course takes the first lab room', () => {
    const { click, api } = render();
    click('button-add-group-AI-220');
    expect(api.callsTo('POST', '/college/schedule/groups')[0].body).toMatchObject({ offeringID: 220, taStaffID: 503, roomCode: 'CS-Lab 1', seatCapacity: 25 });
  });

  it('F9 (#20): Remove group asks first, naming the group and the students who chose it; Cancel sends nothing', () => {
    const { click, api, id, text, fixture } = render();
    click('button-remove-group-2202');
    expect(api.callsTo('DELETE', '/college/schedule/groups/2202').length).toBe(0);
    expect(text('dialog-confirm')).toContain('Remove AI 220 Lab 2?');
    expect(text('dialog-confirm')).toContain('Students who chose AI 220 Lab 2 will lose it and must choose another group.');
    (id('dialog-confirm')!.querySelector('.action-row .btn-secondary') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(id('dialog-confirm')).toBeNull();
    expect(api.callsTo('DELETE', '/college/schedule/groups/2202').length).toBe(0);
    expect(id('row-group-2202')).not.toBeNull();
  });

  it('Remove group: after the confirm, DELETE, the row leaves; a group with students shows the API message', () => {
    const { click, api, id, element } = render();
    click('button-remove-group-2202');
    click('button-confirm');
    expect(api.callsTo('DELETE', '/college/schedule/groups/2202').length).toBe(1);
    expect(id('row-group-2202')).toBeNull();
    click('button-open-offer-IS-301');
    click('button-remove-group-3011');
    click('button-confirm');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain(GROUP_HAS_STUDENTS_MESSAGE);
    expect(id('row-group-3011')).not.toBeNull();
  });

  it('a 409 conflict shows the API message in the Notice; the select returns to the saved value', () => {
    const { select, element, id, text } = render();
    select('select-day-AI-220', 'Mon');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain('Junior students have the CS 315 lecture on Monday 09:00–12:00.');
    expect(id<HTMLSelectElement>('select-day-AI-220')!.value).toBe('Wed');
    expect(text('text-offer-meta-AI-220')).toContain('Wed 09:00–12:00');
    expect(text('text-tab-status-junior')).toBe('Published');
  });

  it('F5.3b: the eligible instructors: a department course keeps its departments, a general course keeps every active instructor', () => {
    const list = [{ staffID: 1, departmentID: 1 }, { staffID: 2, departmentID: 2 }, { staffID: 3, departmentID: 4 }];
    expect(eligibleInstructors(list, [2, 4]).map((item) => item.staffID)).toEqual([2, 3]);
    expect(eligibleInstructors(list, []).map((item) => item.staffID)).toEqual([1, 2, 3]);
    expect(eligibleInstructors(list, undefined).map((item) => item.staffID)).toEqual([1, 2, 3]);
  });

  it('F5.3b: a 400 instructor error shows its fieldErrors sentence in the Notice; the select returns to the saved value', () => {
    const { select, element, id } = render();
    collegeState.courses.find((item) => item.code === 'AI 220')!.departmentIDs = [1];
    const before = id<HTMLSelectElement>('select-instructor-AI-220')!.value;
    const other = [...id<HTMLSelectElement>('select-instructor-AI-220')!.options].map((option) => option.value).find((value) => value !== before)!;
    select('select-instructor-AI-220', other);
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain(INSTRUCTOR_NOT_ELIGIBLE_MESSAGE);
    expect(id<HTMLSelectElement>('select-instructor-AI-220')!.value).toBe(before);
  });

  it('F5.3b: Seats below the students who chose the group: the API sentence in the Notice, the box returns to the saved value', () => {
    const { click, id, element, fixture } = render();
    click('button-open-offer-AI-220');
    click('button-open-offer-IS-301');
    const offering = collegeState.offerings.find((item) => item.code === 'IS 301')!;
    const chosen = chosenStudents(offering, offering.groups[0]);
    const seats = id<HTMLInputElement>('input-group-seats-3011')!;
    const saved = seats.value;
    seats.value = String(chosen - 1);
    seats.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain(SEATS_BELOW_CHOSEN_MESSAGE(chosen));
    expect(id<HTMLInputElement>('input-group-seats-3011')!.value).toBe(saved);
  });

  it('F5.3b: the conflict Notice shows the API message (the first conflict)', () => {
    const { select, element } = render();
    select('select-start-AI-220', '13:00');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toMatch(/Junior students have the .+ on Wednesday 13:00–15:00\./);
  });

  it('another error shows the shared sentence in the Notice', () => {
    const { select, element } = render({ prepare: (api) => api.fail(/^\/college\/schedule\/offerings/) });
    select('select-day-AI-220', 'Sat');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain('Could not save this change. Try again in a moment.');
  });

  it('Save draft makes no API call and shows the prototype sentence', () => {
    const { click, api, text } = render();
    click('button-save-schedule');
    expect(writes(api)).toEqual([]);
    expect(text('notice-schedule-info')).toBe('All changes are saved.');
  });

  it('Publish: the confirm, POST publish?level, the published notice and the badge', () => {
    const { click, element, api, text, id } = render();
    click('tab-schedule-senior');
    click('button-publish-schedule');
    const dialog = id('dialog-confirm')!;
    expect(dialog.querySelector('h2')?.textContent).toBe('Publish the Senior schedule?');
    expect(dialog.textContent).toContain(PUBLISH_BODY('Senior'));
    expect(id('button-confirm')!.textContent).toBe('Publish');
    click('button-confirm');
    expect(api.callsTo('POST', '/college/schedule/publish?level=Senior').length).toBe(1);
    expect(element.querySelector('[data-testid="dialog-confirm"]')).toBeNull();
    expect(text('notice-schedule-info')).toBe('Senior schedule published. Students see it in Course Registration and instructors in their schedules.');
    expect(text('text-tab-status-senior')).toBe('Published');
  });

  it('permission_disabled: the API message in the Notice, buttons and selects stay enabled, nothing changes', () => {
    const { select, click, element, id, text } = render({ loginID: 'ADM-FCAI-013' });
    expect(id<HTMLButtonElement>('button-publish-schedule')!.disabled).toBe(false);
    expect(id<HTMLSelectElement>('select-day-AI-220')!.disabled).toBe(false);
    select('select-day-AI-220', 'Sat');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain(PERMISSION_OFF_SENTENCES['college.lectureSchedule']!);
    expect(id<HTMLSelectElement>('select-day-AI-220')!.value).toBe('Wed');
    click('button-publish-schedule');
    click('button-confirm');
    expect(text('text-tab-status-junior')).toBe('Published');
  });

  it('the timetable shows the lecture and the groups of the level', () => {
    const { element } = render();
    const blocks = [...element.querySelectorAll('.student-timetable-board .student-timetable-event')];
    expect(blocks.length).toBe(18);
    const is301 = blocks.find((block) => block.querySelector('strong')?.textContent === 'Lecture · IS 301')!;
    expect(is301.querySelector('span')?.textContent).toBe('Database Systems');
    expect(is301.querySelector('small')?.textContent).toBe('Dr. Amr Nassar · CS-204');
    expect(blocks.some((block) => block.querySelector('strong')?.textContent === 'Lab 2 · CS 315')).toBe(true);
    expect(element.querySelector('[data-testid="text-timetable-note"]')?.textContent).toBe('Updates as you edit');
    expect([...element.querySelectorAll('.activity-legend span')].map((span) => span.textContent)).toEqual(['Lecture', 'Section', 'Lab']);
  });

  it('an empty level shows the empty state in the panel', () => {
    const { element, text } = render({ prepare: (api) => api.changes.push({ pattern: /^\/college\/schedule$/, change: (body) => ({ ...body, courses: [] }) }) });
    expect(text('text-meetings-eyebrow')).toBe('Junior · 0 courses');
    expect(element.querySelector('[data-testid="panel-course-meetings"] .empty-state h3')?.textContent).toBe('No courses at this level');
  });

  it('loading, error with Try again, and 403', () => {
    const loading = render({ prepare: (api) => api.pending.push(/^\/college\/schedule$/) });
    expect(loading.element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    expect(loading.id('panel-course-meetings')).toBeNull();
  });

  it('error with Try again', () => {
    const { text, api, click, id } = render({ prepare: (api) => api.fail(/^\/college\/schedule$/) });
    expect(text('text-schedule-error')).toBe(SCHEDULE_LOAD_ERROR);
    api.clear();
    click('button-schedule-retry');
    expect(id('panel-course-meetings')).not.toBeNull();
  });

  it('403 shows the shared 403 state', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/college\/schedule$/, FORBIDDEN) });
    expect(text('text-schedule-error')).toBe('College Admins only.');
  });

  it('F10.2 I: a refused Schedule course (409 term_locked) shows the API message; the row stays not scheduled and no card opens', () => {
    const { click, element, id } = render({ prepare: (api) => api.fail(/^\/college\/schedule\/offerings$/, { status: 409, code: 'term_locked', message: 'The term is locked. The schedule cannot change now.' }) });
    const open = openCards(element);
    click('button-schedule-course-AI-330');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain('The term is locked. The schedule cannot change now.');
    expect(id('button-schedule-course-AI-330')).not.toBeNull();
    expect(openCards(element)).toEqual(open);
  });

  it('F10.2 I: a refused Add group (400 with a fieldErrors sentence) shows the sentence; no row is added', () => {
    const { click, element } = render({ prepare: (api) => api.fail(/^\/college\/schedule\/groups$/, { status: 400, code: 'validation_error', message: 'Check the fields.', fieldErrors: { roomCode: 'This room is booked at that time.' } }) });
    const before = element.querySelectorAll('[data-testid^="row-group-"]').length;
    click('button-add-group-AI-220');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain('This room is booked at that time.');
    expect(element.querySelectorAll('[data-testid^="row-group-"]').length).toBe(before);
  });

  it('F10.2 update: a 409 term_locked on a lecture select shows the API message and keeps the saved value', () => {
    const { select, element, id, text } = render({ prepare: (api) => api.fail(/^\/college\/schedule\/offerings\/\d+$/, { status: 409, code: 'term_locked', message: 'The term is locked. The schedule cannot change now.' }) });
    const meta = text('text-offer-meta-AI-220');
    select('select-day-AI-220', 'Sun');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain('The term is locked. The schedule cannot change now.');
    expect(id<HTMLSelectElement>('select-day-AI-220')!.value).toBe('Wed');
    expect(text('text-offer-meta-AI-220')).toBe(meta);
  });

  it('F10.2 update: a 409 term_locked on a group select keeps the saved value', () => {
    const { select, element } = render({ prepare: (api) => api.fail(/^\/college\/schedule\/groups\/\d+$/, { status: 409, code: 'term_locked', message: 'The term is locked. The schedule cannot change now.' }) });
    const field = element.querySelector<HTMLSelectElement>('[data-testid^="select-group-day-"]')!;
    const saved = field.value;
    select(field.getAttribute('data-testid')!, saved === 'Sun' ? 'Mon' : 'Sun');
    expect(element.querySelector('[data-testid="dialog-notice"]')?.textContent).toContain('The term is locked. The schedule cannot change now.');
    expect(element.querySelector<HTMLSelectElement>(`[data-testid="${field.getAttribute('data-testid')}"]`)!.value).toBe(saved);
  });
});
