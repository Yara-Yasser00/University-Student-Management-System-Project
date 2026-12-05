import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TermService } from '../../../core/term/term.service';
import { StudentResults } from '../../../models';
import { pendingTerm, publishedTerm, resultsSample } from '../results-exams.testing';
import { StudentService } from '../student.service';
import { RESULTS_LOAD_ERROR, StudentResultsPage } from './student-results.page';

describe('StudentResultsPage', () => {
  let calls: number;

  function render(data: StudentResults | { status: number; code: string; message: string } = resultsSample()) {
    calls = 0;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: StudentService,
          useValue: {
            getStudentResults: () => {
              calls++;
              return 'terms' in data ? of(data) : throwError(() => data);
            },
          },
        },
        { provide: TermService, useValue: { current: () => of({ termID: 1, academicYear: '2026/2027', termName: 'First' }) } },
      ],
    });
    const fixture = TestBed.createComponent(StudentResultsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const all = (selector: string) => [...element.querySelectorAll(selector)];
    const id = (testId: string) => q(`[data-testid="${testId}"]`);
    return { fixture, element, q, all, id };
  }

  it('shows the heading with the term eyebrow and the info strip with the academic status', () => {
    const { q, all } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(q('.page-header h1')?.textContent).toBe('Academic Results');
    expect(q('.page-description')?.textContent).toBe('Published term results and cumulative standing.');
    expect(all('.student-info-strip .detail-item').map((item) => item.textContent)).toEqual([
      'Student NameMariam Khaled Hassan',
      'Student IDST-2021-0842',
      'LevelJunior',
      'DepartmentInformation Systems',
      'Enrollment StatusContinuing',
    ]);
  });

  it('D53: shows the academic status as sent; "General Division" with no department', () => {
    const data = resultsSample();
    data.student = { ...data.student, academicStatus: 'Graduated', departmentName: null };
    const { all } = render(data);
    const values = all('.student-info-strip .detail-item strong').map((item) => item.textContent);
    expect(values[3]).toBe('General Division');
    expect(values[4]).toBe('Graduated');
  });

  it('D54: there is no sample text and no sample note', () => {
    const { q, id } = render(resultsSample());
    expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(id('text-results-demo-note')).toBeNull();
  });

  it('D52: one panel per term in the order sent, Published or Pending', () => {
    const { all } = render();
    const panels = all('.term-result-panel');
    expect(panels.map((panel) => panel.querySelector('h2')?.textContent)).toEqual(['First Term 2025/2026', 'Second Term 2025/2026', 'First Term 2026/2027']);
    expect(panels.map((panel) => panel.querySelector('.section-heading .eyebrow')?.textContent)).toEqual(['Term record', 'Term record', 'Term record']);
    const pills = panels.map((panel) => panel.querySelector('.section-heading .status-pill')!);
    expect(pills.map((pill) => pill.textContent)).toEqual(['Published', 'Published', 'Pending']);
    expect(pills[0].classList).toContain('status-active');
    expect(pills[2].classList).toContain('status-neutral');
  });

  it('a published term: the table with the letters as sent (P and F) and the summary bar', () => {
    const { id } = render(resultsSample([publishedTerm()]));
    const panel = id('panel-term-12')!;
    const rows = [...panel.querySelectorAll('.student-results-table tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent));
    expect(rows).toEqual([
      ['CS 210', 'Data Structures', '3', '89 / 100', 'A−'],
      ['UNI 202', 'Community Service', '0', '100 / 100', 'P'],
      ['UNI 203', 'Volunteer Practicum', '0', '55 / 100', 'F'],
    ]);
    expect(panel.querySelector('.student-code')?.textContent).toBe('CS 210');
    expect(panel.querySelectorAll('.grade-letter').length).toBe(3);
    const summary = [...panel.querySelectorAll('.term-summary-bar.student-term-summary > div')].map((item) => item.textContent);
    expect(summary).toEqual(['Registered Hours3', 'Earned Hours3', 'Semester GPA3.70', 'Cumulative GPA3.62']);
    expect(panel.querySelectorAll('strong.student-gpa').length).toBe(2);
    expect(panel.querySelector('.empty-state')).toBeNull();
  });

  it('a pending term: the "Results not published yet" box, no table, no summary bar', () => {
    const { id } = render(resultsSample([pendingTerm()]));
    const panel = id('panel-term-13')!;
    expect(panel.querySelector('.empty-state h3')?.textContent).toBe('Results not published yet');
    expect(panel.querySelector('.empty-state p')?.textContent).toBe('Term results will be available after the registrar publishes them.');
    expect(panel.querySelector('table')).toBeNull();
    expect(panel.querySelector('.term-summary-bar')).toBeNull();
  });

  it('no terms: the "No results yet" panel, and the Grading Scale still shows', () => {
    const { id, all } = render(resultsSample([]));
    expect(id('panel-results-empty')?.querySelector('h3')?.textContent).toBe('No results yet');
    expect(id('panel-results-empty')?.querySelector('p')?.textContent).toBe('Your term results will appear here after they are published.');
    expect(all('.student-grading-table tbody tr').length).toBe(12);
  });

  it('D52: the Grading Scale table from the API scale plus the P / F row', () => {
    const { all, id } = render();
    expect(id('panel-grading-scale')?.querySelector('h2')?.textContent).toBe('Grading Scale');
    const rows = all('.student-grading-table tbody tr').map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent));
    expect(rows[0]).toEqual(['A', '4.00', '90–100']);
    expect(rows.map((row) => row[2])).toEqual(['90–100', '85–89', '80–84', '75–79', '70–74', '65–69', '60–64', '56–59', '53–55', '50–52', '0–49', 'Pass / Fail']);
    expect(rows.map((row) => row[0]).slice(0, 11)).toEqual(['A', 'A−', 'B+', 'B', 'B−', 'C+', 'C', 'C−', 'D+', 'D', 'F']);
    expect(rows[11]).toEqual(['P / F', 'Not calculated', 'Pass / Fail']);
  });

  it('shows the error state with retry; a 403 permission_disabled shows the page sentence, another 403 the API message', () => {
    const { id, fixture } = render({ status: 500, code: 'unexpected_response', message: 'x' });
    expect(id('text-results-error')?.textContent).toBe(RESULTS_LOAD_ERROR);
    (id('button-results-retry') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(calls).toBe(2);
    TestBed.resetTestingModule();
    expect(render({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' }).id('text-results-error')?.textContent).toBe('Viewing results is turned off by the University Admin.');
    TestBed.resetTestingModule();
    expect(render({ status: 403, code: 'forbidden', message: 'Students only.' }).id('text-results-error')?.textContent).toBe('Students only.');
  });

  it('F7: the letter shows the API passed: a failed course has the danger tone and the Failed title; the page does not compare totals', () => {
    const { element } = render();
    const failed = element.querySelector('[data-testid="text-result-letter-3"]')!;
    expect([failed.textContent, failed.classList.contains('grade-letter-failed'), failed.getAttribute('title')]).toEqual(['F', true, 'Failed']);
    const passed = element.querySelector('[data-testid="text-result-letter-1"]')!;
    expect([passed.textContent, passed.classList.contains('grade-letter-failed'), passed.getAttribute('title')]).toEqual(['A−', false, 'Passed']);
    const term = publishedTerm();
    term.courses[0] = { ...term.courses[0], totalScore: 30, letter: 'D', passed: true };
    TestBed.resetTestingModule();
    const other = render(resultsSample([term])).element.querySelector('[data-testid="text-result-letter-1"]')!;
    expect(other.classList.contains('grade-letter-failed')).toBe(false);
  });
});
