import { ApiError } from '../../../models';
import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';
import { TestBed } from '@angular/core/testing';
import { collegeState } from '../testing/mock-college-admin-data';
import { CONFLICTS_EXIST_MESSAGE, EXAM_EXISTS_MESSAGE } from '../testing/mock-college-exams-results';
import { FORBIDDEN, FakeCollegeApi, renderCollegePage } from '../college-admin.testing';
import { EXAMS_DESCRIPTION, EXAMS_LOAD_ERROR, EXAMS_PUBLISH_BODY, EXAM_COMPLETED_TITLE, CollegeExamsPage } from './college-exams.page';
import { EXAM_REQUIRED_MESSAGE, NO_COURSE_LEFT, examCreateBody, examUpdateBody } from './exam-form-dialog';

describe('CollegeExamsPage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => (TestBed.resetTestingModule(), renderCollegePage(CollegeExamsPage, options));
  const notice = (element: HTMLElement) => element.querySelector('[data-testid="dialog-notice"]')?.textContent ?? '';
  const rowIDs = (element: HTMLElement) => [...element.querySelectorAll('[data-testid^="row-exam-"]')].map((row) => row.getAttribute('data-testid')!.slice(9));

  it('heading, description, the two buttons and the tabs with their status', () => {
    const { element, text } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Exams');
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Faculty of Computers & Artificial Intelligence · 2026/2027 · First Term');
    expect(element.querySelector('.page-header')?.textContent).toContain(EXAMS_DESCRIPTION);
    expect(text('button-save-exams')).toBe('Save draft');
    expect(text('button-publish-exams')).toBe('Publish Midterm');
    expect(text('text-exam-tab-status-midterm')).toBe('Unpublished changes');
    expect(text('text-exam-tab-status-final')).toBe('Draft');
  });

  it('the table: rows by date, the seat text, the committee head and the conflict rows', () => {
    const { element, id, text } = render();
    expect(rowIDs(element)).toEqual(['3', '1', '21', '2', '12', '22', '13', '24', '23']);
    expect(text('text-exam-count')).toBe('9 exams');
    const row = id('row-exam-1')!;
    expect(row.textContent).toContain('Thu, 12 Nov 2026');
    expect(row.textContent).toContain('09:00–11:00');
    expect(row.textContent).toContain('16 / 250 seats');
    expect(row.querySelector('.status-pill')?.textContent).toBe('Assigned');
    expect(id('row-exam-2')!.textContent).toContain('Not assigned');
    expect(['1', '21', '12', '22', '23'].every((key) => id(`row-exam-${key}`)!.classList.contains('ca-row-conflict'))).toBe(true);
    expect(id('row-exam-2')!.classList.contains('ca-row-conflict')).toBe(false);
  });

  it('the conflict banner: the count and one line per conflict', () => {
    const { element, text } = render();
    expect(text('text-exam-conflict-count')).toBe('3 conflicts must be fixed before publishing:');
    expect([...element.querySelectorAll('[data-testid="text-exam-conflict"]')].map((item) => item.textContent)).toEqual([
      'Junior students have IS 301 and CS 340 at the same time on Thu 12 Nov 2026.',
      'Main Hall 1 is booked for IS 215 at the same time on Tue 17 Nov 2026.',
      'IS 330 has 17 students but CS-Lab 5 seats 15.',
    ]);
  });

  it('the level filter narrows the rows but keeps the whole conflict banner', () => {
    const page = render();
    page.select('select-exam-level', 'Freshman');
    expect(rowIDs(page.element)).toEqual(['12', '13']);
    expect(page.text('text-exam-count')).toBe('2 exams');
    expect(page.text('text-exam-conflict-count')).toContain('3 conflicts');
    expect(page.api.calls.at(-1)?.query).toEqual({ type: 'Midterm', level: 'Freshman' });
  });

  it('the Final tab: its rows, no banner, Publish Final', () => {
    const page = render();
    page.click('tab-exams-final');
    expect(rowIDs(page.element)).toEqual(['4', '5', '15', '6', '16']);
    expect(page.id('notice-exam-conflicts')).toBeNull();
    expect(page.text('button-publish-exams')).toBe('Publish Final');
  });

  it('Save draft shows the info notice and calls nothing', () => {
    const page = render();
    const before = page.api.calls.length;
    page.click('button-save-exams');
    expect(page.text('notice-exams-info')).toBe('All changes are saved.');
    expect(page.api.calls.length).toBe(before);
  });

  it('Assign seat numbers sends the exams shown and reports the count', () => {
    const page = render();
    page.select('select-exam-level', 'Senior');
    page.click('button-assign-seats');
    expect(page.api.callsTo('POST', '/college/exams/seats?type=Midterm')[0].body).toEqual({ examIDs: [24] });
    expect(page.text('notice-exams-info')).toBe('6 seat numbers assigned.');
    expect(page.id('row-exam-24')!.querySelector('.status-pill')?.textContent).toBe('Assigned');
    page.click('button-assign-seats');
    expect(page.text('notice-exams-info')).toBe('No new seat numbers were needed.');
  });

  it('Publish with conflicts: the confirm, then the API message in the Notice', () => {
    const page = render();
    page.click('button-publish-exams');
    expect(page.id('dialog-confirm')!.querySelector('h2')?.textContent).toBe('Publish the midterm timetable?');
    expect(page.id('dialog-confirm')!.textContent).toContain(EXAMS_PUBLISH_BODY);
    page.click('button-confirm');
    expect(notice(page.element)).toContain(CONFLICTS_EXIST_MESSAGE);
    expect(collegeState.examStatus.Midterm).toBe('UnpublishedChanges');
  });

  it('Publish Final: the info notice and the new tab status', () => {
    const page = render();
    page.click('tab-exams-final');
    page.click('button-publish-exams');
    page.click('button-confirm');
    expect(page.text('notice-exams-info')).toBe('Final timetable published to students.');
    expect(page.text('text-exam-tab-status-final')).toBe('Published');
    expect(page.text('button-publish-exams')).toBe('Published');
    expect(page.id<HTMLButtonElement>('button-publish-exams')!.disabled).toBe(true);
    page.click('tab-exams-midterm');
    expect(page.text('text-exam-tab-status-midterm')).not.toBe('Published');
    expect(page.text('button-publish-exams')).toBe('Publish Midterm');
    expect(page.id<HTMLButtonElement>('button-publish-exams')!.disabled).toBe(false);
  });

  it('Add exam: the defaults, only courses without a midterm, and the new row', () => {
    const page = render();
    page.click('button-add-exam');
    const modal = page.id('modal-exam')!;
    expect(modal.getAttribute('aria-label')).toBe('Add midterm exam');
    expect(page.options('select-exam-course').map(([, label]) => label)).toEqual([
      'AI 220 · Applied Machine Learning', 'CS 240 · Object-Oriented Programming', 'IS 420 · IT Project Management', 'IT 410 · Information Security', 'MTH 220 · Linear Algebra', 'STA 201 · Applied Statistics',
    ]);
    expect(page.id<HTMLInputElement>('input-exam-date')!.value).toBe('2026-11-24');
    expect(page.id<HTMLSelectElement>('select-exam-duration')!.value).toBe('2');
    expect(page.id<HTMLSelectElement>('select-exam-room')!.value).toBe('Main Hall 1');
    expect(page.id<HTMLInputElement>('input-exam-committee')!.value).toBe('Committee J');
    page.select('select-exam-course', '420');
    page.click('button-save-exam');
    expect(page.api.callsTo('POST', '/college/exams')[0].body).toMatchObject({ offeringID: 420, examType: 'Midterm', examDate: '2026-11-24', startTime: '09:00:00', endTime: '11:00:00' });
    expect(page.id('modal-exam')).toBeNull();
    expect(page.text('text-exam-count')).toBe('10 exams');
  });

  it('Add exam: an empty committee stays in the pop-up with the page sentence', () => {
    const page = render();
    page.click('button-add-exam');
    page.type('input-exam-committee', '  ');
    page.click('button-save-exam');
    expect(page.text('text-exam-form-error')).toBe(EXAM_REQUIRED_MESSAGE);
    expect(page.api.callsTo('POST', '/college/exams')).toEqual([]);
  });

  it('Add exam: no course left shows the plain sentence', () => {
    const page = render();
    page.click('tab-exams-final');
    page.api.changes.push({ pattern: /^\/college\/lookups\/offerings$/, change: () => [] });
    page.click('button-add-exam');
    expect(page.text('text-exam-no-course')).toBe(NO_COURSE_LEFT('Final'));
  });

  it('Edit: the course is locked, the values are filled; a conflict answer stays in the pop-up', () => {
    const page = render();
    page.click('button-edit-exam-2');
    expect(page.id('modal-exam')!.getAttribute('aria-label')).toBe('Edit CS 315 midterm');
    expect(page.id<HTMLSelectElement>('select-exam-course')!.disabled).toBe(true);
    expect(page.text('text-exam-registered')).toBe('16 students are registered in CS 315.');
    expect(page.id<HTMLInputElement>('input-exam-date')!.value).toBe('2026-11-16');
    page.type('input-exam-date', '2026-11-12');
    page.select('select-exam-start', '09:00');
    page.click('button-save-exam');
    expect(page.text('text-exam-form-error')).toBe('Junior students have CS 315 and IS 301 at the same time on Thu 12 Nov 2026.');
    expect(page.id('modal-exam')).not.toBeNull();
    expect(collegeState.exams.find((item) => item.examID === 2)!.date).toBe('2026-11-16');
  });

  it('Edit: exam_exists and field errors from the API', () => {
    const page = render({ prepare: (api) => api.fail(/^\/college\/exams\/2$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { roomCode: 'Choose a room from the list.', other: 'Something else.' } }) });
    page.click('button-edit-exam-2');
    page.click('button-save-exam');
    expect(page.text('error-roomCode')).toBe('Choose a room from the list.');
    expect(page.text('text-exam-form-error')).toBe('Something else.');
    const second = render({
      prepare: (api) => {
        api.changes.push({ pattern: /^\/college\/lookups\/offerings$/, change: () => [{ offeringID: 301, courseCode: 'IS 301', courseName: 'Database Systems', level: 'Junior' }] });
        api.changes.push({ pattern: /^\/college\/exams$/, change: (body) => ({ ...body, exams: [] }) });
      },
    });
    second.click('button-add-exam');
    second.click('button-save-exam');
    expect(second.text('text-exam-form-error')).toBe(EXAM_EXISTS_MESSAGE('Midterm'));
  });

  describe('F10.2 E: completed exam lock (optional completed field)', () => {
    const withCompleted = (value: boolean) => (api: FakeCollegeApi) =>
      api.changes.push({ pattern: /^\/college\/exams$/, change: (body: Record<string, unknown>) => ({ ...body, exams: (body['exams'] as { examID: number }[]).map((exam) => ({ ...exam, completed: exam.examID === 1 ? value : false })) }) });

    it('completed true: the disabled lock icon with the title replaces the pencil', () => {
      const { id } = render({ prepare: withCompleted(true) });
      const lock = id<HTMLButtonElement>('button-locked-exam-1')!;
      expect(lock.disabled).toBe(true);
      expect(lock.getAttribute('title')).toBe(EXAM_COMPLETED_TITLE);
      expect(lock.getAttribute('aria-label')).toBe(EXAM_COMPLETED_TITLE);
      expect(lock.querySelector('svg')).not.toBeNull();
      expect(id('button-edit-exam-1')).toBeNull();
      expect(id('button-edit-exam-2')).not.toBeNull();
    });

    it('completed false: the pencil stays', () => {
      const { id } = render({ prepare: withCompleted(false) });
      expect(id('button-edit-exam-1')).not.toBeNull();
      expect(id('button-locked-exam-1')).toBeNull();
    });

    it('without the field: every row has the pencil, as today', () => {
      const { element } = render();
      expect(element.querySelectorAll('[data-testid^="button-locked-exam-"]').length).toBe(0);
      expect(element.querySelectorAll('[data-testid^="button-edit-exam-"]').length).toBe(9);
    });
  });

  it('the request bodies: the end time is the start plus the duration', () => {
    const form = { offeringID: '420', examDate: '2026-11-24', start: '11:00', hours: 3, roomCode: 'CS-118', committeeName: ' Committee K ', headStaffID: '101' };
    expect(examUpdateBody(form)).toEqual({ examDate: '2026-11-24', startTime: '11:00:00', endTime: '14:00:00', roomCode: 'CS-118', committeeName: 'Committee K', headStaffID: 101 });
    expect(examCreateBody(form, 'Final')).toMatchObject({ offeringID: 420, examType: 'Final' });
  });

  it('ADM-FCAI-013: every write shows the API message; nothing is disabled', () => {
    const page = render({ loginID: 'ADM-FCAI-013' });
    expect(page.id<HTMLButtonElement>('button-assign-seats')!.disabled).toBe(false);
    page.click('button-assign-seats');
    expect(notice(page.element)).toContain(PERMISSION_OFF_SENTENCES['college.exams']!);
    page.click('button-edit-exam-2');
    page.click('button-save-exam');
    expect(page.text('text-exam-form-error')).toBe(PERMISSION_OFF_SENTENCES['college.exams']!);
  });

  it('empty state for a level without exams', () => {
    const page = render();
    page.click('tab-exams-final');
    page.select('select-exam-level', 'Senior');
    expect(page.element.textContent).toContain('No exams yet');
    expect(page.element.textContent).toContain('Add an exam to build the Final timetable.');
  });

  it('loading, error with Try again, and 403', () => {
    const loading = render({ prepare: (api) => api.pending.push(/^\/college\/exams$/) });
    expect(loading.element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    const failing = render({ prepare: (api) => api.fail(/^\/college\/exams$/) });
    expect(failing.text('text-exams-error')).toBe(EXAMS_LOAD_ERROR);
    failing.api.clear();
    failing.click('button-exams-retry');
    expect(failing.id('table-exams')).not.toBeNull();
    expect(render({ prepare: (api) => api.fail(/^\/college\/exams$/, FORBIDDEN) }).text('text-exams-error')).toBe('College Admins only.');
  });

  describe('F10.2 I: API refusals in the exam pop-up', () => {
    it('fieldErrors.examDate shows under the date input', () => {
      const page = render({ prepare: (api) => api.fail(/^\/college\/exams\/2$/, { status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { examDate: 'The exam date must be inside the term.' } }) });
      page.click('button-edit-exam-2');
      page.click('button-save-exam');
      expect(page.text('error-examDate')).toBe('The exam date must be inside the term.');
      expect(page.text('text-exam-form-error')).toBeNull();
    });

    it('a 409 exam_completed shows its message in the pop-up and keeps it open', () => {
      const page = render({ prepare: (api) => api.fail(/^\/college\/exams\/2$/, { status: 409, code: 'exam_completed', message: 'This exam is completed and cannot be edited.' }) });
      page.click('button-edit-exam-2');
      page.click('button-save-exam');
      expect(page.text('text-exam-form-error')).toBe('This exam is completed and cannot be edited.');
      expect(page.id('modal-exam')).not.toBeNull();
    });

    it('committees: a 409 for a head already in another committee shows its message', () => {
      const page = render({ prepare: (api) => api.fail(/^\/college\/exams\/2$/, { status: 409, code: 'head_in_other_committee', message: 'Dr. Amr Nassar already heads Committee B at that time.' }) });
      page.click('button-edit-exam-2');
      page.click('button-save-exam');
      expect(page.text('text-exam-form-error')).toBe('Dr. Amr Nassar already heads Committee B at that time.');
      expect(page.id('modal-exam')).not.toBeNull();
    });

    it('a 409 with fieldErrors.headStaffID shows under the committee head select', () => {
      const page = render({ prepare: (api) => api.fail(/^\/college\/exams\/2$/, { status: 409, code: 'head_in_other_committee', message: 'x', fieldErrors: { headStaffID: 'This instructor already heads another committee at that time.' } }) });
      page.click('button-edit-exam-2');
      page.click('button-save-exam');
      expect(page.text('error-headStaffID')).toBe('This instructor already heads another committee at that time.');
    });
  });

  describe('F10.2 update: committee head conflicts (type "head")', () => {
    const HEAD = { type: 'head', first: 'CS 315', second: 'IS 301', date: '2026-11-12', from: '09:00:00', to: '11:00:00', message: 'Dr. Amr Nassar already heads IS 301 at the same time on Thu 12 Nov 2026.' };

    it('the banner shows the head conflict with its API message and marks both rows; an empty message makes no empty row', () => {
      const { element, text } = render({
        prepare: (api) => api.changes.push({ pattern: /^\/college\/exams$/, change: (body: Record<string, unknown>) => ({ ...body, conflicts: [HEAD, { ...HEAD, message: '' }] }) }),
      });
      const lines = [...element.querySelectorAll('[data-testid="text-exam-conflict"]')].map((line) => line.textContent);
      expect(lines).toEqual([HEAD.message]);
      expect(text('text-exam-conflict-count')).toBe('1 conflict must be fixed before publishing:');
      const marked = [...element.querySelectorAll('tr.ca-row-conflict')].map((row) => row.querySelector('.ins-code')?.textContent);
      expect(marked).toEqual(expect.arrayContaining(['CS 315', 'IS 301']));
    });

    it('a Publish refusal (409 conflicts_exist) shows the API message and each conflict message, then reloads', () => {
      const page = render({
        prepare: (api) => api.fail(/^\/college\/exams\/publish/, { status: 409, code: 'conflicts_exist', message: '1 conflicts must be fixed before publishing.', conflicts: [HEAD, { ...HEAD, message: '' }] as unknown as ApiError['conflicts'] }),
      });
      const before = page.api.callsTo('GET', '/college/exams').length;
      page.click('button-publish-exams');
      page.click('button-confirm');
      expect(notice(page.element)).toContain(`1 conflicts must be fixed before publishing. ${HEAD.message}`);
      expect(notice(page.element).match(/already heads/g)).toHaveLength(1);
      expect(page.api.callsTo('GET', '/college/exams').length).toBe(before + 1);
    });

    it('a save refused with 409 exam_conflict (head) shows the API message in the pop-up', () => {
      const page = render({ prepare: (api) => api.fail(/^\/college\/exams\/2$/, { status: 409, code: 'exam_conflict', message: HEAD.message, conflicts: [HEAD] as unknown as ApiError['conflicts'] }) });
      page.click('button-edit-exam-2');
      page.click('button-save-exam');
      expect(page.text('text-exam-form-error')).toBe(HEAD.message);
      expect(page.id('modal-exam')).not.toBeNull();
    });
  });
});
