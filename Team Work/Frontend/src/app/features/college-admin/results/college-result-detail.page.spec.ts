import { PERMISSION_OFF_SENTENCES } from '../../../core/api/permission-sentences';
import { TestBed } from '@angular/core/testing';
import { RESULTS_INVALID_STATUS } from '../testing/mock-college-exams-results';
import { DEPRIVED_FINAL_MESSAGE, ONE_DECIMAL_MESSAGE, markRangeMessage } from '../testing/mock-grading';
import { DEPRIVED_TEXT } from '../../../shared/deprived-tag/deprived-tag';
import { CollegeResultDetail } from '../../../models';
import { correctionBoxes } from './correction-dialog';
import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { correctionTime } from '../college-format';
import { CollegeResultDetailPage, RESULT_LOAD_ERROR } from './college-result-detail.page';
import { CORRECTION_PLACEHOLDER, NO_MARK_CHANGED, correctionChanges } from './correction-dialog';

describe('CollegeResultDetailPage', () => {
  const render = (offeringID: string, options: Parameters<typeof renderCollegePage>[1] = {}) => (TestBed.resetTestingModule(), renderCollegePage(CollegeResultDetailPage, { ...options, params: { offeringID } }));
  const notice = (element: HTMLElement) => element.querySelector('[data-testid="dialog-notice"]')?.textContent ?? '';
  const buttons = (page: ReturnType<typeof render>) => ['button-return-results', 'button-approve-results', 'button-publish-results'].filter((key) => page.id(key));

  it('Submitted: heading, Return and Approve, the stepper, the summary cards and the marks', () => {
    const page = render('220');
    const header = page.element.querySelector('.page-header')!;
    expect(header.querySelector('.eyebrow')?.textContent).toBe('Results · Junior');
    expect(header.querySelector('h1')?.textContent).toBe('AI 220 · Applied Machine Learning');
    expect(header.textContent).toContain('Instructor: Dr. Nabil Farouk · 3 credit hours · 17 students');
    expect(buttons(page)).toEqual(['button-return-results', 'button-approve-results']);
    expect(page.element.querySelector('.ins-steps li.current')?.textContent).toContain('Submitted');
    expect(page.id('notice-result-status')).toBeNull();
    expect(['passed', 'failed', 'rate', 'incomplete'].map((key) => page.id(`card-summary-${key}`)!.querySelector('strong')?.textContent)).toEqual(['14', '3', '82%', '0']);
    const row = page.id('row-result-student-220001')!;
    expect(row.textContent).toContain('Ahmed Samir Farag');
    expect(row.textContent).toContain('76');
    expect(row.querySelector('.grade-letter')?.textContent).toBe('B');
    expect(row.querySelector('.status-pill')?.textContent).toBe('Passed');
    expect(page.id('button-correct-220001')).toBeNull();
    expect(page.id('panel-corrections')).toBeNull();
  });

  it('Draft and Returned: the lock note with the reason as sent; no buttons', () => {
    const draft = render('301');
    expect(buttons(draft)).toEqual([]);
    expect(draft.text('notice-result-status')).toBe('The instructor has not submitted this course yet.');
    const returned = render('315');
    expect(returned.text('notice-result-status')).toContain('The instructor has not submitted this course yet. Returned with note: “');
    expect(returned.element.querySelector('.ins-steps li.current')?.textContent).toContain('Draft');
  });

  it('Approved: Publish only; Published: the note, Correct buttons and the corrections panel', () => {
    expect(buttons(render('340'))).toEqual(['button-publish-results']);
    const page = render('330');
    expect(buttons(page)).toEqual([]);
    expect(page.text('notice-result-status')).toBe('Published. Each student sees these results once all of his or her courses in this term are published.');
    expect(page.id('button-correct-330001')).not.toBeNull();
    const first = page.id('row-correction-1')!.textContent!;
    expect(first).toContain('Ahmed Samir Farag');
    expect(first).toContain('9 → 6');
    expect(first).toContain('Sara Adel');
    expect(first).toContain(correctionTime('2026-11-30T09:15:00Z'));
  });

  it('Approve: the confirm, the new status and the info notice', () => {
    const page = render('220');
    page.click('button-approve-results');
    expect(page.id('dialog-confirm')!.querySelector('h2')?.textContent).toBe('Approve these results?');
    expect(page.id('dialog-confirm')!.textContent).toContain('Results for AI 220 will be approved. They stay hidden from students until you publish them.');
    page.click('button-confirm');
    expect(page.text('notice-result-info')).toBe('Results approved. Publish them when you are ready.');
    expect(buttons(page)).toEqual(['button-publish-results']);
  });

  it('Publish: the confirm with the student count and the info notice', () => {
    const page = render('340');
    page.click('button-publish-results');
    expect(page.id('dialog-confirm')!.textContent).toContain('17 students: each sees the CS 340 results once all of his or her courses in this term are published.');
    page.click('button-confirm');
    expect(page.text('notice-result-info')).toBe('Results published to students.');
    expect(page.text('notice-result-status')).toBe('Published. Each student sees these results once all of his or her courses in this term are published.');
  });

  it('Return: disabled until a reason (spaces do not count), maxlength 300, the trimmed reason is sent', () => {
    const page = render('320');
    page.click('button-return-results');
    const confirm = () => page.id<HTMLButtonElement>('button-confirm')!;
    expect(page.id('dialog-confirm')!.querySelector('h2')?.textContent).toBe('Return results to the instructor?');
    expect(page.id('dialog-confirm')!.textContent).toContain('The course goes back to Draft and Dr. Amr Nassar can edit the grades again.');
    expect(confirm().disabled).toBe(true);
    expect(page.id('input-return-reason')!.getAttribute('maxlength')).toBe('300');
    page.type('input-return-reason', '   ');
    expect(confirm().disabled).toBe(true);
    page.type('input-return-reason', '  Oral grades are missing.  ');
    expect(confirm().disabled).toBe(false);
    page.click('button-confirm');
    expect(page.api.callsTo('POST', '/college/results/320/return')[0].body).toEqual({ reason: 'Oral grades are missing.' });
    expect(page.id('dialog-confirm')).toBeNull();
    expect(page.text('notice-result-info')).toBe('Results returned to the instructor.');
    expect(page.text('notice-result-status')).toContain('Returned with note: “Oral grades are missing.”');
  });

  it('Return: a field error under the box; a 409 in the pop-up notice and the detail reloads', () => {
    const page = render('320', { prepare: (api) => api.fail(/\/return$/, { status: 400, code: 'validation_error', message: 'x', fieldErrors: { reason: 'The reason must be 300 characters or fewer.' } }) });
    page.click('button-return-results');
    page.type('input-return-reason', 'Fix.');
    page.click('button-confirm');
    expect(page.text('error-return-reason')).toBe('The reason must be 300 characters or fewer.');
    const second = render('320', { prepare: (api) => api.fail(/\/return$/, { status: 409, code: 'invalid_status', message: RESULTS_INVALID_STATUS.return }) });
    second.click('button-return-results');
    second.type('input-return-reason', 'Fix.');
    const before = second.api.callsTo('GET', '/college/results/320').length;
    second.click('button-confirm');
    expect(second.text('text-return-error')).toBe(RESULTS_INVALID_STATUS.return);
    expect(second.api.callsTo('GET', '/college/results/320').length).toBe(before + 1);
  });

  it('a 409 on Approve shows the Notice and reloads the detail', () => {
    const page = render('220', { prepare: (api) => api.fail(/\/approve$/, { status: 409, code: 'invalid_status', message: RESULTS_INVALID_STATUS.approve }) });
    page.click('button-approve-results');
    page.click('button-confirm');
    expect(notice(page.element)).toContain(RESULTS_INVALID_STATUS.approve);
    expect(page.api.callsTo('GET', '/college/results/220').length).toBe(2);
  });

  it('Correct: the pop-up with the marks and limits; only changed components are sent', () => {
    const page = render('330');
    page.click('button-correct-330001');
    const modal = page.id('modal-correction')!;
    expect(modal.getAttribute('aria-label')).toBe('Correct grades · Ahmed Samir Farag');
    expect(modal.textContent).toContain('Midterm / 10');
    expect(modal.textContent).toContain('Final / 50');
    expect(page.id<HTMLInputElement>('input-correct-midterm')!.value).toBe('6');
    expect(page.id('input-correction-reason')!.getAttribute('placeholder')).toBe(CORRECTION_PLACEHOLDER);
    page.click('button-save-correction');
    expect(page.text('text-correction-error')).toBe(NO_MARK_CHANGED);
    page.type('input-correct-final', '45');
    page.click('button-save-correction');
    expect(page.text('error-correction-reason')).toBe(CORRECTION_PLACEHOLDER);
    expect(page.api.callsTo('POST', '/college/results/330/corrections')).toEqual([]);
    page.type('input-correction-reason', 'Final re-marked.');
    page.click('button-save-correction');
    expect(page.api.callsTo('POST', '/college/results/330/corrections')[0].body).toEqual({ enrollmentID: 330001, reason: 'Final re-marked.', changes: [{ component: 'Final', newMark: 45 }] });
    expect(page.id('modal-correction')).toBeNull();
    expect(page.text('notice-result-info')).toBe('Grades corrected for Ahmed Samir Farag.');
    expect(page.id('row-correction-3')!.textContent).toContain('36 → 45');
    expect(page.id('row-result-student-330001')!.textContent).toContain('85');
  });

  it('Correct: the API limit sentence under the box and 403 in the pop-up notice', () => {
    const page = render('330');
    page.click('button-correct-330001');
    page.type('input-correct-oral', '12');
    page.type('input-correction-reason', 'Check.');
    page.click('button-save-correction');
    expect(page.text('error-correct-oral')).toBe(markRangeMessage(10));
    expect(page.id('text-correction-error')).toBeNull();
    const locked = render('330', { loginID: 'ADM-FCAI-013' });
    locked.click('button-correct-330001');
    locked.type('input-correct-oral', '6');
    locked.type('input-correction-reason', 'Check.');
    locked.click('button-save-correction');
    expect(locked.text('text-correction-error')).toBe(PERMISSION_OFF_SENTENCES['college.correctGrades']!);
  });

  it('correctionChanges: empty boxes and equal values are left out', () => {
    const student = { enrollmentID: 1, studentID: 1, loginID: 'x', nameEn: 'x', total: null, letter: null, result: null, deprived: false, marks: { attendance: 8, practical: null, midterm: 18, oral: 7, final: 21 } };
    expect(correctionChanges(student, { attendance: '8', practical: '', midterm: '19.5', oral: '7', final: '21' })).toEqual([{ component: 'Midterm', newMark: 19.5 }]);
  });

  it('ADM-FCAI-013: Approve and Publish show the API message in the Notice', () => {
    const page = render('220', { loginID: 'ADM-FCAI-013' });
    page.click('button-approve-results');
    page.click('button-confirm');
    expect(notice(page.element)).toContain(PERMISSION_OFF_SENTENCES['college.approveResults']!);
    expect(page.element.querySelector('[data-testid="dialog-notice"] h2')?.textContent).toBe('Cannot approve results');
    const publish = render('340', { loginID: 'ADM-FCAI-013' });
    publish.click('button-publish-results');
    publish.click('button-confirm');
    expect(notice(publish.element)).toContain(PERMISSION_OFF_SENTENCES['college.publishResults']!);
    expect(publish.element.querySelector('[data-testid="dialog-notice"] h2')?.textContent).toBe('Cannot publish results');
  });

  it('Not found, loading, error with Try again, and 403', () => {
    const missing = render('9999');
    expect(missing.id('panel-result-not-found')!.textContent).toContain('Course not found');
    missing.click('button-back-results');
    expect(missing.navigated).toEqual(['/admin/college/results']);
    const loading = render('220', { prepare: (api) => api.pending.push(/^\/college\/results\/220$/) });
    expect(loading.element.querySelector('.portal-content')!.getAttribute('aria-busy')).toBe('true');
    const failing = render('220', { prepare: (api) => api.fail(/^\/college\/results\/220$/) });
    expect(failing.text('text-result-error')).toBe(RESULT_LOAD_ERROR);
    failing.api.clear();
    failing.click('button-result-retry');
    expect(failing.id('table-result-students')).not.toBeNull();
    expect(render('220', { prepare: (api) => api.fail(/^\/college\/results\/220$/, FORBIDDEN) }).text('text-result-error')).toBe('College Admins only.');
  });
  describe('F7: limits, result and deprivation from the API', () => {
    const PROJECT = { attendance: 0, practical: 50, midterm: 0, oral: 50, final: 0 };
    const asProject = (body: Record<string, unknown>) => {
      const detail = body as unknown as CollegeResultDetail;
      return { ...detail, limits: PROJECT, students: detail.students.map((item) => ({ ...item, marks: { attendance: null, practical: 40, midterm: null, oral: 45, final: null }, total: 85, letter: 'A−', result: 'Passed' })) };
    };
    const deprivedAhmed = (body: Record<string, unknown>) => {
      const detail = body as unknown as CollegeResultDetail;
      return { ...detail, students: detail.students.map((item) => (item.enrollmentID === 330001 ? { ...item, deprived: true, marks: { ...item.marks, final: 0 }, letter: 'F', result: 'Failed' } : item)) };
    };

    it('the mark columns and their max come from limits: a limit of 0 hides the column', () => {
      const normal = render('220');
      expect(['attendance', 'practical', 'midterm', 'oral', 'final'].map((key) => normal.id('column-result-' + key)?.textContent)).toEqual(['Attendance/ 10', 'Practical/ 20', 'Midterm/ 10', 'Oral/ 10', 'Final/ 50']);
      expect(normal.text('text-result-total-max')).toContain('100');
      const project = render('330', { prepare: (api) => api.changes.push({ pattern: /^\/college\/results\/330$/, change: asProject }) });
      expect(['attendance', 'practical', 'midterm', 'oral', 'final'].map((key) => project.id('column-result-' + key) !== null)).toEqual([false, true, false, true, false]);
      expect(project.id('column-result-practical')?.textContent).toContain('/ 50');
      const row = project.id('row-result-student-330001')!;
      expect(row.querySelector('.grade-letter')?.textContent).toBe('A−');
      expect(row.querySelector('.status-pill')?.textContent).toBe('Passed');
      project.click('button-correct-330001');
      expect(['attendance', 'practical', 'midterm', 'oral', 'final'].map((key) => project.id('input-correct-' + key)?.getAttribute('max') ?? null)).toEqual([null, '50', null, '50', null]);
    });

    it('the legends say 50 (text only); letter and result are shown as the API sends them', () => {
      const page = render('220', { prepare: (api) => api.changes.push({ pattern: /^\/college\/results\/220$/, change: (body) => ({ ...body, students: (body as unknown as CollegeResultDetail).students.map((item) => (item.enrollmentID === 220001 ? { ...item, total: 95, letter: 'F', result: 'Failed' } : item)) }) }) });
      expect([page.text('text-legend-passed'), page.text('text-legend-failed')]).toEqual(['Total 50 or more', 'Below 50']);
      const row = page.id('row-result-student-220001')!;
      expect(row.querySelector('.grade-letter')?.textContent).toBe('F');
      expect(row.querySelector('.status-pill')?.textContent).toBe('Failed');
    });

    it('a deprived student: the tag on the row, the Final locked in the pop-up and never sent', () => {
      const page = render('330', { prepare: (api) => api.changes.push({ pattern: /^\/college\/results\/330$/, change: deprivedAhmed }) });
      const row = page.id('row-result-student-330001')!;
      expect(row.querySelector('[data-testid="tag-deprived"]')?.textContent?.trim()).toBe(DEPRIVED_TEXT);
      expect(row.querySelector('[data-testid="tag-deprived"]')?.classList.contains('status-danger')).toBe(true);
      expect(page.id('row-result-student-330002')?.querySelector('[data-testid="tag-deprived"]') ?? null).toBeNull();
      page.click('button-correct-330001');
      expect(page.id<HTMLInputElement>('input-correct-final')!.disabled).toBe(true);
      expect(page.id<HTMLInputElement>('input-correct-final')!.value).toBe('0');
      page.type('input-correct-final', '40');
      page.type('input-correct-oral', '9');
      page.type('input-correction-reason', 'Appeal.');
      page.click('button-save-correction');
      expect(page.api.callsTo('POST', '/college/results/330/corrections')[0].body).toEqual({ enrollmentID: 330001, reason: 'Appeal.', changes: [{ component: 'Oral', newMark: 9 }] });
    });

    it('a 400 under changes[i].newMark goes under the box of the i-th change sent', () => {
      const page = render('330', { prepare: (api) => api.fail(/\/corrections$/, { status: 400, code: 'validation_error', message: 'x', fieldErrors: { 'changes[1].newMark': DEPRIVED_FINAL_MESSAGE } }) });
      page.click('button-correct-330001');
      page.type('input-correct-midterm', '7');
      page.type('input-correct-final', '40');
      page.type('input-correction-reason', 'Check.');
      page.click('button-save-correction');
      expect(page.text('error-correct-final')).toBe(DEPRIVED_FINAL_MESSAGE);
      expect(page.id('error-correct-midterm')).toBeNull();
      expect(page.id('text-correction-error')).toBeNull();
    });

    it('correctionBoxes: the used components with their max; a deprived Final is locked', () => {
      expect(correctionBoxes(PROJECT, false)).toEqual([{ key: 'practical', max: 50, locked: false }, { key: 'oral', max: 50, locked: false }]);
      const limits = { attendance: 10, practical: 0, midterm: 10, oral: 20, final: 60 };
      expect(correctionBoxes(limits, true).map((box) => [box.key, box.max, box.locked])).toEqual([['attendance', 10, false], ['midterm', 10, false], ['oral', 20, false], ['final', 60, true]]);
      const student = { enrollmentID: 1, studentID: 1, loginID: 'x', nameEn: 'x', total: null, letter: null, result: null, deprived: true, marks: { attendance: 8, practical: null, midterm: 8, oral: 15, final: 0 } };
      expect(correctionChanges(student, { attendance: '8', practical: '5', midterm: '9', oral: '15', final: '30' }, limits)).toEqual([{ component: 'Midterm', newMark: 9 }]);
    });
  });

  describe('F7c: the correction sentences of the API', () => {
    it('7.55 gets the decimal sentence under its own box (changes[1]); the general message is not shown', () => {
      const page = render('330');
      page.click('button-correct-330001');
      page.type('input-correct-attendance', '9');
      page.type('input-correct-oral', '7.55');
      page.type('input-correction-reason', 'Check.');
      page.click('button-save-correction');
      const body = page.api.callsTo('POST', '/college/results/330/corrections')[0].body as { changes: { component: string; newMark: unknown }[] };
      expect(body.changes).toEqual([{ component: 'Attendance', newMark: 9 }, { component: 'Oral', newMark: 7.55 }]);
      expect(page.text('error-correct-oral')).toBe('The mark can have one decimal place only.');
      expect(page.text('error-correct-oral')).toBe(ONE_DECIMAL_MESSAGE);
      expect(page.id('error-correct-attendance')).toBeNull();
      expect(page.id('text-correction-error')).toBeNull();
    });

    it('below 0 and above the limit get the range sentence; 7.5 is accepted', () => {
      const page = render('330');
      page.click('button-correct-330001');
      page.type('input-correct-midterm', '-1');
      page.type('input-correction-reason', 'Check.');
      page.click('button-save-correction');
      expect(page.text('error-correct-midterm')).toBe('The mark must be between 0 and 10.');
      page.type('input-correct-midterm', '10.5');
      page.click('button-save-correction');
      expect(page.text('error-correct-midterm')).toBe(markRangeMessage(10));
      page.type('input-correct-midterm', '7.5');
      page.click('button-save-correction');
      expect(page.id('modal-correction')).toBeNull();
      expect(page.text('notice-result-info')).toBe('Grades corrected for Ahmed Samir Farag.');
    });
  });
});
