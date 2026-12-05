import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CLOCK } from '../../../core/clock';
import { TermService } from '../../../core/term/term.service';
import { ScheduleView } from '../../../models';
import { scheduleSample } from '../schedule-attendance.testing';
import { NO_COURSES, SCHEDULE_LOAD_ERROR, StudentSchedulePage } from './student-schedule.page';
import { StudentScheduleService } from './student-schedule.service';

describe('StudentSchedulePage', () => {
  function render(data: ScheduleView | { status: number; code: string; message: string } = scheduleSample()) {
    TestBed.configureTestingModule({
      providers: [
        { provide: StudentScheduleService, useValue: { get: () => ('meetings' in data ? of(data) : throwError(() => data)) } },
        { provide: TermService, useValue: { current: () => of({ termID: 1, academicYear: '2026/2027', termName: 'First' }) } },
      ],
    });
    const fixture = TestBed.createComponent(StudentSchedulePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const id = <T extends Element = HTMLElement>(testId: string) => q<T>(`[data-testid="${testId}"]`);
    const click = (testId: string) => {
      id(testId)!.click();
      fixture.detectChanges();
    };
    const info = () => [...element.querySelectorAll('.schedule-info .detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    return { fixture, element, q, id, click, info };
  }

  it('shows the heading with the term eyebrow, the view switch and the info strip', () => {
    const { q, id, info } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(q('.page-header h1')?.textContent).toBe('My Schedule');
    expect(q('.page-description')?.textContent).toBe('Registered classes for the current term.');
    const grid = id('button-schedule-grid-view')!;
    expect(grid.classList).toContain('active');
    expect(grid.getAttribute('aria-selected')).toBe('true');
    expect(id('button-schedule-list-view')!.getAttribute('aria-selected')).toBe('false');
    expect(info()).toEqual([
      ['Academic Advisor', 'Dr. Amr Nassar'],
      ['Advisor Email', 'amr.nassar@hurghada.edu'],
      ['Student Name', 'Mariam Khaled Hassan'],
      ['Student ID', 'ST-2021-0842'],
      ['Department', 'Information Systems'],
      ['Level', 'Junior'],
    ]);
  });

  it('D43: the eyebrow has no sample text', () => {
    expect(render(scheduleSample()).q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
  });

  it('Grid View: the timetable has six days (D42, no Friday), sorted events and three signatures', () => {
    const { element, id } = render();
    expect([...element.querySelectorAll('.student-day-label')].map((day) => day.textContent)).toEqual(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']);
    expect(element.querySelectorAll('.student-timetable-event').length).toBe(6);
    const signatures = id('schedule-signatures')!;
    expect(signatures.className).toContain('signature-grid schedule-signatures student-signatures');
    expect(signatures.classList).not.toContain('two-signatures');
    expect([...signatures.querySelectorAll(':scope > span')].map((item) => item.textContent)).toEqual(['Student', 'Advisor', 'Head of Department']);
    expect(id('schedule-list')).toBeNull();
  });

  it('General Division: "General Division" and two signatures', () => {
    const data = { ...scheduleSample(), student: { ...scheduleSample().student, departmentName: null, level: 'Freshman' as const } };
    const { id, info } = render(data);
    expect(info()[4]).toEqual(['Department', 'General Division']);
    expect(id('schedule-signatures')!.classList).toContain('two-signatures');
    expect([...id('schedule-signatures')!.querySelectorAll(':scope > span')].map((item) => item.textContent)).toEqual(['Student', 'Advisor']);
  });

  it('shows "—" for a missing advisor and email', () => {
    const { info } = render({ ...scheduleSample(), advisor: null });
    expect(info().slice(0, 2)).toEqual([['Academic Advisor', '—'], ['Advisor Email', '—']]);
  });

  it('List View: sorted rows, merged Day cells and "—" for a lecture group', () => {
    const { click, element, id } = render();
    click('button-schedule-list-view');
    expect(id('button-schedule-list-view')!.classList).toContain('active');
    expect(id('schedule-signatures')).toBeNull();
    const rows = [...element.querySelectorAll('.student-schedule-table tbody tr')];
    expect(rows.length).toBe(6);
    const merged = [...element.querySelectorAll('.student-merged-day')];
    expect(merged.map((cell) => [cell.textContent, cell.getAttribute('rowspan')])).toEqual([['Saturday', '1'], ['Sunday', '1'], ['Monday', '1'], ['Tuesday', '2'], ['Thursday', '1']]);
    expect(rows[4].querySelectorAll('td').length).toBe(6);
    const tuesday = [...rows[3].querySelectorAll('td')].map((cell) => cell.textContent);
    expect(tuesday).toEqual(['Tuesday', '09:00–12:00', 'IS 320 · Systems Analysis & Design', 'Dr. Amr Nassar', 'Lecture', '—', 'CS-106']);
    expect([...rows[4].querySelectorAll('td')].map((cell) => cell.textContent)).toEqual(['13:00–15:00', 'CS 315 · Operating Systems', 'Eng. Karim Fathy', 'Lab', '1', 'CS-Lab 2']);
    expect(rows[3].querySelector('.student-date')?.textContent).toBe('09:00–12:00');
    expect(rows[3].querySelector('.student-code')?.textContent).toBe('IS 320');
    click('button-schedule-grid-view');
    expect(id('schedule-signatures')).not.toBeNull();
  });

  it('D44: no eyebrow when the registration was never saved', () => {
    const { click, id, element } = render();
    click('button-schedule-list-view');
    expect(id('text-registration-accepted')).toBeNull();
    expect(element.querySelector('[data-testid="schedule-list"] .eyebrow')).toBeNull();
  });

  it('D44: "Registration accepted on" with the save time', () => {
    const savedAt = new Date(2026, 11, 1, 9, 30).toISOString();
    const { click, id } = render({ ...scheduleSample(), registrationSavedAt: savedAt });
    click('button-schedule-list-view');
    expect(id('text-registration-accepted')?.textContent).toBe('Registration accepted on: 1 Dec 2026, 09:30');
  });

  it('no meetings: the notice in both views and the empty state in the List View', () => {
    const { id, click, element } = render({ ...scheduleSample(), meetings: [] });
    expect(id('notice-schedule-empty')?.textContent).toBe(NO_COURSES);
    expect(element.querySelector('.empty-state')).toBeNull();
    click('button-schedule-list-view');
    expect(element.querySelector('.empty-state h3')?.textContent).toBe('No registered classes');
    expect(element.querySelector('.empty-state p')?.textContent).toBe('Saved course groups will appear in this schedule.');
    expect(id('notice-schedule-empty')?.textContent).toBe(NO_COURSES);
  });

  it('D43: the empty notice says only that no courses are registered', () => {
    expect(render({ ...scheduleSample(), meetings: [] }).id('notice-schedule-empty')?.textContent).toBe(NO_COURSES);
  });

  it('Print calls window.print()', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const { id, q } = render();
    expect(id('button-print-schedule')!.classList).toContain('no-print');
    expect(q('.student-view-switch')!.classList).toContain('no-print');
    id('button-print-schedule')!.click();
    expect(print).toHaveBeenCalledTimes(1);
    print.mockRestore();
  });

  it('shows the load error, or the API message for a 403', () => {
    expect(render({ status: 500, code: 'unexpected_response', message: 'x' }).id('text-schedule-error')?.textContent).toBe(SCHEDULE_LOAD_ERROR);
    TestBed.resetTestingModule();
    expect(render({ status: 403, code: 'permission_disabled', message: 'Turned off.' }).id('text-schedule-error')?.textContent).toBe('Turned off.');
  });

  it('print only (block 21): a hidden letterhead with the student block, and the print time under the signatures', () => {
    TestBed.overrideProvider(CLOCK, { useValue: () => new Date(2026, 11, 4, 9, 30) });
    const { element, id } = render();
    const head = id('schedule-print-head')!;
    expect(head.hidden).toBe(true);
    expect(head.querySelector('.document-title-block h2')?.textContent).toBe('Class Schedule');
    expect(head.querySelector('.document-title-block p')?.textContent).toBe('Academic Year 2026/2027 · First Term');
    expect(head.querySelectorAll('.document-logo').length).toBe(2);
    const fields = [...head.querySelectorAll('.form-info-grid .detail-item span')].map((span) => span.textContent);
    expect(fields).toEqual(['Academic Advisor', 'Advisor Email', 'Student Name', 'Student ID', 'Department', 'Level']);
    const time = id('text-schedule-print-time')!;
    expect(time.hidden).toBe(true);
    expect(time.textContent).toBe('Print date and time: 4 Dec 2026, 09:30');
    expect(element.querySelector('.portal-content')!.classList).toContain('student-print-sheet');
  });

  it('print only (block 22): the signature lines stay on the screen; print hides them inside the print sheet', () => {
    const { element, id } = render();
    const signatures = id('schedule-signatures')!;
    expect(signatures.hidden).toBe(false);
    expect(signatures.closest('.student-print-sheet')).toBe(element.querySelector('.portal-content'));
    expect(id('text-schedule-print-time')!.previousElementSibling).toBe(signatures);
  });
});
