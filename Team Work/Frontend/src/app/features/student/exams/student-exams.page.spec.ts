import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CLOCK } from '../../../core/clock';
import { TermService } from '../../../core/term/term.service';
import { StudentExams } from '../../../models';
import { examsSample } from '../results-exams.testing';
import { StudentService } from '../student.service';
import { DEPRIVED_TEXT } from '../../../shared/deprived-tag/deprived-tag';
import { EXAMS_LOAD_ERROR, StudentExamsPage } from './student-exams.page';

describe('StudentExamsPage', () => {
  function render(data: StudentExams | { status: number; code: string; message: string } = examsSample()) {
    TestBed.configureTestingModule({
      providers: [
        { provide: StudentService, useValue: { getStudentExams: () => ('exams' in data ? of(data) : throwError(() => data)) } },
        { provide: TermService, useValue: { current: () => of({ termID: 1, academicYear: '2026/2027', termName: 'First' }) } },
        { provide: CLOCK, useValue: () => new Date(2026, 9, 12, 10, 5) },
      ],
    });
    const fixture = TestBed.createComponent(StudentExamsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const id = (testId: string) => q(`[data-testid="${testId}"]`);
    const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    const click = (testId: string) => {
      (id(testId) as HTMLElement).click();
      fixture.detectChanges();
    };
    const rows = () => [...element.querySelectorAll('.student-exam-table tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent?.trim()));
    return { fixture, element, q, id, text, click, rows };
  }

  it('shows the heading with the print time, the Print button and the info strip', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const { q, id, element } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(q('.page-header h1')?.textContent).toBe('Student Exam Schedule');
    expect(q('.page-description')?.textContent).toBe('Print date and time: 12 Oct 2026, 10:05');
    const button = id('button-print-exams') as HTMLButtonElement;
    expect(button.className).toBe('btn-secondary no-print');
    button.click();
    expect(print).toHaveBeenCalledTimes(1);
    print.mockRestore();
    expect([...element.querySelectorAll('.student-info-strip .detail-item')].map((item) => item.textContent)).toEqual([
      'Student NameMariam Khaled Hassan', 'Student IDST-2021-0842', 'TermFirst Term', 'Academic Year2026/2027',
    ]);
  });

  it('D54: there is no sample text and no sample note', () => {
    const { q, id } = render(examsSample());
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(id('text-exams-demo-note')).toBeNull();
  });

  it('D55: Midterm opens first, sorted by date; the next exam skips the completed one', () => {
    const { id, rows, text } = render();
    expect(id('tab-exams-midterm')?.getAttribute('aria-selected')).toBe('true');
    expect(id('tab-exams-midterm')?.classList).toContain('active');
    expect(rows().map((row) => row[0])).toEqual(['Thu, 08 Oct 2026', 'Thu, 12 Nov 2026', 'Mon, 16 Nov 2026']);
    expect(text('[data-testid="card-next-exam"] .exam-date')).toBe('NOV122026');
    expect(text('[data-testid="card-next-exam"] .eyebrow')).toBe('Next examination · Midterm');
    expect(text('[data-testid="card-next-exam"] h2')).toBe('Database Systems');
    expect(text('[data-testid="card-next-exam"] p:not(.eyebrow)')).toBe('Thu, 12 Nov 2026 · 09:00–11:00 · Main Hall 2');
    expect(text('[data-testid="card-next-exam"] .exam-meta')).toBe('Committee A · Seat B-24');
  });

  it('D56, D57: seat cells, the merged no-seat cell and the Completed badge', () => {
    const { rows, element } = render();
    expect(rows()).toEqual([
      ['Thu, 08 Oct 2026', 'IS 320', 'Systems Analysis & Design', '09:00–11:00', 'Committee C', 'CS-106', 'A-12', 'Completed'],
      ['Thu, 12 Nov 2026', 'IS 301', 'Database Systems', '09:00–11:00', 'Committee A', 'Main Hall 2', 'B-24', ''],
      ['Mon, 16 Nov 2026', 'CS 315', 'Operating Systems', '11:00–13:00', 'Seat numbers not assigned yet', ''],
    ]);
    const merged = element.querySelector('.student-unassigned-seat')!;
    expect(merged.getAttribute('colspan')).toBe('3');
    expect(element.querySelector('.student-exam-row .status-pill.status-active')?.textContent).toBe('Completed');
    expect([...element.querySelectorAll('tbody tr')].every((row) => row.classList.contains('student-exam-row'))).toBe(true);
  });

  it('D57 (changed): the last column is headed "Status" and shows only the Completed badge of a completed exam', () => {
    const { element } = render();
    expect(element.querySelector('.student-exam-table thead th:last-child')?.textContent).toBe('Status');
    const status = [...element.querySelectorAll('tbody tr')].map((row) => row.querySelector('td:last-child')!);
    expect(status.map((cell) => cell.textContent?.trim())).toEqual(['Completed', '', '']);
    expect(status.map((cell) => cell.querySelectorAll('.status-pill').length)).toEqual([1, 0, 0]);
    expect(status.map((cell) => cell.children.length)).toEqual([1, 0, 0]);
  });

  it('Final tab: every row merged, the next exam is IS 301 on Sat, 09 Jan 2027 with the seat text', () => {
    const { click, rows, text, id } = render();
    click('tab-exams-final');
    expect(id('tab-exams-final')?.getAttribute('aria-selected')).toBe('true');
    expect(rows().map((row) => row.length)).toEqual([6, 6, 6]);
    expect(text('[data-testid="card-next-exam"] .exam-date')).toBe('JAN092027');
    expect(text('[data-testid="card-next-exam"] .eyebrow')).toBe('Next examination · Final');
    expect(text('[data-testid="card-next-exam"] .exam-meta')).toBe('Committee A · Seat numbers not assigned yet');
  });

  it('the next exam is the first one when every exam is completed', () => {
    const data = examsSample();
    data.exams = data.exams.map((item) => ({ ...item, completed: true }));
    const page = render(data);
    expect(page.text('[data-testid="card-next-exam"] h2')).toBe('Systems Analysis & Design');
    expect(page.text('[data-testid="card-next-exam"] .eyebrow')).toBe('First examination · Midterm');
  });

  it('an empty tab: the empty state and no Next examination card', () => {
    const data = examsSample();
    data.exams = data.exams.filter((item) => item.examType === 'Midterm');
    const { click, id, element } = render(data);
    expect(id('card-next-exam')).not.toBeNull();
    click('tab-exams-final');
    expect(id('card-next-exam')).toBeNull();
    expect(element.querySelector('.student-exam-table')).toBeNull();
    expect(element.querySelector('.empty-state h3')?.textContent).toBe('No exams published yet');
    expect(element.querySelector('.empty-state p')?.textContent).toBe('The Final exam timetable will appear here after it is published.');
  });

  it('shows the error state; a 403 permission_disabled shows the page sentence, another 403 the API message', () => {
    expect(render({ status: 500, code: 'unexpected_response', message: 'x' }).id('text-exams-error')?.textContent).toBe(EXAMS_LOAD_ERROR);
    TestBed.resetTestingModule();
    const forbidden = render({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' });
    expect(forbidden.id('text-exams-error')?.textContent).toBe('Viewing the exam schedule is turned off by the University Admin.');
    expect(forbidden.id('button-exams-retry')).not.toBeNull();
    TestBed.resetTestingModule();
    expect(render({ status: 403, code: 'forbidden', message: 'Students only.' }).id('text-exams-error')?.textContent).toBe('Students only.');
  });

  it('print only (block 21): a hidden letterhead, the title of the selected tab and the print time', () => {
    const { id, click } = render();
    const head = id('exams-print-head') as HTMLElement;
    expect(head.hidden).toBe(true);
    expect(head.querySelector('.document-title-block h2')?.textContent).toBe('Student Exam Schedule');
    expect(head.querySelector('.document-title-block p')?.textContent).toBe('Academic Year 2026/2027 · First Term');
    expect([...head.querySelectorAll('.form-info-grid .detail-item span')].map((span) => span.textContent)).toEqual(['Student Name', 'Student ID', 'Term', 'Academic Year']);
    const title = id('text-exams-print-title') as HTMLElement;
    expect(title.hidden).toBe(true);
    expect(title.textContent).toBe('Midterm Exams');
    click('tab-exams-final');
    expect(id('text-exams-print-title')?.textContent).toBe('Final Exams');
    expect(id('text-exams-print-time')?.textContent).toBe('Print date and time: 12 Oct 2026, 10:05');
  });

  it('print only (block 22): Status is the last header and the last cell of every row, so print can hide it with :last-child', () => {
    const { element } = render();
    const table = element.querySelector('.student-exam-table')!;
    expect(table.closest('.student-print-sheet')).not.toBeNull();
    expect(table.querySelectorAll('colgroup col').length).toBe(8);
    expect(table.querySelector('thead th:last-child')?.textContent).toBe('Status');
    const rows = [...table.querySelectorAll('tbody tr')];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const cells = [...row.children];
      const spans = cells.reduce((sum, cell) => sum + Number(cell.getAttribute('colspan') ?? 1), 0);
      expect(spans).toBe(8);
      expect(cells.at(-1)!.classList.contains('student-unassigned-seat')).toBe(false);
    }
    expect(table.querySelector('.student-unassigned-seat')?.nextElementSibling).toBe(table.querySelector('.student-unassigned-seat')?.parentElement?.lastElementChild);
  });

  it('F7: the deprived tag shows on the Final row only, from the API flag', () => {
    const data = examsSample();
    data.exams = data.exams.map((item) => (item.courseCode === 'CS 315' ? { ...item, deprived: item.examType === 'Final' } : item));
    const { element, click } = render(data);
    expect(element.querySelector('[data-testid="tag-deprived"]')).toBeNull();
    click('tab-exams-final');
    const tagged = [...element.querySelectorAll('.student-exam-table tbody tr')].filter((row) => row.querySelector('[data-testid="tag-deprived"]'));
    expect(tagged.length).toBe(1);
    expect(tagged[0].textContent).toContain('CS 315');
    expect(tagged[0].querySelector('[data-testid="tag-deprived"]')?.textContent?.trim()).toBe(DEPRIVED_TEXT);
  });

  it('F7b: the deprived tag is inside the Status cell, the last cell of the row, which the print drops (usms-additions block 22)', () => {
    const data = examsSample();
    data.exams = data.exams.map((item) => (item.examType === 'Final' ? { ...item, deprived: true, seatNumber: item.courseCode === 'CS 315' ? 'C-03' : null } : item));
    const { element, click } = render(data);
    click('tab-exams-final');
    const rows = [...element.querySelectorAll('.student-exam-table tbody tr')];
    expect(rows.length).toBeGreaterThan(1);
    for (const row of rows) {
      const tag = row.querySelector('[data-testid="tag-deprived"]')!;
      expect(tag).not.toBeNull();
      expect(tag.closest('td')).toBe(row.lastElementChild);
    }
    expect(element.querySelector('.student-exam-table thead th:last-child')?.textContent).toBe('Status');
  });
});
