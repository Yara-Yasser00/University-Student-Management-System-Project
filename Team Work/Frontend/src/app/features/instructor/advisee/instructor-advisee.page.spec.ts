import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { AdviseeRecord } from '../../../models';
import { InstructorService } from '../instructor.service';
import { adviseeFormSample, adviseeRecordSample } from '../instructor.testing';
import { DEPRIVED_TEXT } from '../../../shared/deprived-tag/deprived-tag';
import { ADVISEE_LOAD_ERROR, InstructorAdviseePage } from './instructor-advisee.page';

type Failure = { status: number; code: string; message: string };

describe('InstructorAdviseePage', () => {
  let requested: string[];

  function render(answer: AdviseeRecord | Failure = adviseeRecordSample()) {
    requested = [];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: new BehaviorSubject(convertToParamMap({ id: '1' })) } },
        { provide: AuthService, useValue: { currentUser: () => ({ collegeCode: 'FCAI' }) } },
        {
          provide: InstructorService,
          useValue: {
            advisee: (id: string) => {
              requested.push(id);
              return 'student' in answer ? of(answer) : throwError(() => answer);
            },
            adviseeForm: () => of(adviseeFormSample()),
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorAdviseePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    return { fixture, element, id, text };
  }

  it('loads the advisee of the :id parameter and shows the heading', () => {
    const { element, id, text } = render();
    expect(requested).toEqual(['1']);
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Academic advising · Junior');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Mariam Khaled Hassan');
    expect(element.querySelector('.page-description')?.textContent).toBe('Advisee record for academic follow-up and registration review.');
    expect(text(id('button-back-advising'))).toBe('Back to advising');
  });

  it('shows the info strip with the API academic status (D76)', () => {
    const { element } = render(adviseeRecordSample({ student: { ...adviseeRecordSample().student, academicStatus: 'Suspended' } }));
    const fields = [...element.querySelectorAll('.student-info-strip .detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    expect(fields).toEqual([['Student ID', 'ST-2021-0842'], ['Level', 'Junior'], ['Department', 'Information Systems'], ['College', 'Faculty of Computers & Artificial Intelligence'], ['Status', 'Suspended']]);
  });

  it('shows the summary row from API values: progress ring and the four cards', () => {
    const { element, id, text } = render();
    expect(element.querySelector('.student-attendance-summary.attendance-summary-v2.advisee-summary')).not.toBeNull();
    expect(text(id('ring-advisee-progress'))).toBe('55%complete');
    expect(id('ring-advisee-progress')?.getAttribute('style')).toContain('conic-gradient(hsl(var(--primary)) 55%');
    expect(text(id('text-advisee-credits'))).toBe('72 / 132 credits');
    const cards = [...element.querySelectorAll('.attendance-stat')].map((card) => [...card.children].map((child) => child.textContent));
    expect(cards).toEqual([
      ['Cumulative GPA', '3.47', 'Out of 4.00'],
      ['Registered hours', '18', 'This term · max 21'],
      ['Attendance', '91%', 'All current courses'],
      ['Courses', '3', 'Current term'],
    ]);
    expect(element.querySelectorAll('.attendance-stat')[2].classList.contains('stat-present')).toBe(true);
  });

  it('null GPA and attendance: dashes and the "No published results yet" hint', () => {
    const { element } = render(adviseeRecordSample({ cumulativeGPA: null, attendance: { percent: null, status: null } }));
    const cards = [...element.querySelectorAll('.attendance-stat')];
    expect([...cards[0].children].map((child) => child.textContent)).toEqual(['Cumulative GPA', '—', 'No published results yet']);
    expect(cards[2].querySelector('strong')?.textContent).toBe('—');
    expect(cards[2].classList.contains('stat-muted')).toBe(true);
  });

  it('shows the current courses: term eyebrow, group label or dash, attendance pill or dash', () => {
    const { id, text } = render();
    const panel = id('panel-advisee-current-courses')!;
    expect(panel.querySelector('.eyebrow')?.textContent).toBe('2026/2027 · First Term');
    const rows = [...panel.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => text(cell)));
    expect(rows).toEqual([
      ['IS 301', 'Database Systems', 'Section 2', '3', '85%'],
      ['IS 320', 'Systems Analysis & Design', 'Section 1', '3', '70%Deprived of the final exam'],
      ['STA 201', 'Applied Statistics', '—', '3', '—'],
    ]);
    expect(panel.querySelector('tbody tr:nth-child(2) .status-pill')?.classList.contains('status-danger')).toBe(true);
    expect(id<HTMLButtonElement>('button-advisee-registration-form')!.disabled).toBe(false);
  });

  it('D77: not registered: the button is disabled and the empty state names the term', () => {
    const { id, element } = render(adviseeRecordSample({ registration: { registered: false, totalRegisteredHours: 0, allowedHours: 18 }, currentCourses: [] }));
    expect(id<HTMLButtonElement>('button-advisee-registration-form')!.disabled).toBe(true);
    const panel = id('panel-advisee-current-courses')!;
    expect(panel.querySelector('table')).toBeNull();
    expect(panel.querySelector('.empty-state h3')?.textContent).toBe('Not registered this term');
    expect(panel.querySelector('.empty-state p')?.textContent).toBe('This student has not saved a course registration for 2026/2027 · First Term.');
    expect([...element.querySelectorAll('.attendance-stat')[1].children].map((child) => child.textContent)).toEqual(['Registered hours', '0', 'Not registered yet']);
    expect([...element.querySelectorAll('.attendance-stat')[3].children].map((child) => child.textContent)).toEqual(['Courses', '0', 'Not registered yet']);
  });

  it('D82: not registered with a non-empty currentCourses shows "Not registered this term" and no table', () => {
    const sample = adviseeRecordSample();
    expect(sample.currentCourses.length).toBeGreaterThan(0);
    const { id, element } = render(adviseeRecordSample({ registration: { registered: false, totalRegisteredHours: 0, allowedHours: 18 }, currentCourses: sample.currentCourses }));
    const panel = id('panel-advisee-current-courses')!;
    expect(panel.querySelector('table')).toBeNull();
    expect(panel.querySelector('.empty-state h3')?.textContent).toBe('Not registered this term');
    expect(id<HTMLButtonElement>('button-advisee-registration-form')!.disabled).toBe(true);
    const cards = [...element.querySelectorAll('.attendance-stat')].map((card) => [...card.children].map((child) => child.textContent));
    expect(cards[1]).toEqual(['Registered hours', '0', 'Not registered yet']);
    expect(cards[3]).toEqual(['Courses', '0', 'Not registered yet']);
  });

  it('D82: registered shows the table (decided by registration.registered, not by the course count)', () => {
    const { id, element } = render(adviseeRecordSample({ registration: { registered: true, totalRegisteredHours: 9, allowedHours: 18 } }));
    const panel = id('panel-advisee-current-courses')!;
    expect(panel.querySelector('table')).not.toBeNull();
    expect(panel.querySelector('.empty-state')).toBeNull();
    expect([...element.querySelectorAll('.attendance-stat')[3].children].map((child) => child.textContent)).toEqual(['Courses', '3', 'Current term']);
  });

  it('shows one table per previous term with the grade letters and the semester GPA', () => {
    const { id, text } = render();
    const terms = [...id('panel-advisee-previous-terms')!.querySelectorAll('.advisee-term')];
    expect(terms.map((term) => term.querySelector('h3')?.textContent)).toEqual(['First Term 2024/2025', 'Second Term 2024/2025']);
    expect(terms[0].querySelector('.grade-letter')?.textContent).toBe('B');
    expect(text(terms[0].querySelector('.advisee-term-gpa'))).toBe('Semester GPA 2.60');
  });

  it('no previous terms: "First term at the university"', () => {
    const panel = render(adviseeRecordSample({ previousTerms: [] })).id('panel-advisee-previous-terms')!;
    expect(panel.querySelector('.empty-state h3')?.textContent).toBe('First term at the university');
    expect(panel.querySelector('.empty-state p')?.textContent).toBe('Results will appear here after the first term is published.');
  });

  it('opens and closes the registration form pop-up', () => {
    const { id, fixture } = render();
    expect(id('panel-advisee-registration-form')).toBeNull();
    id<HTMLButtonElement>('button-advisee-registration-form')!.click();
    fixture.detectChanges();
    expect(id('panel-advisee-registration-form')).not.toBeNull();
    id<HTMLButtonElement>('panel-advisee-registration-form')!.querySelector<HTMLButtonElement>('.icon-button')!.click();
    fixture.detectChanges();
    expect(id('panel-advisee-registration-form')).toBeNull();
  });

  it('D76: 404 shows "Student not found" with "Back to advising", not the error state', () => {
    const { id, element, text } = render({ status: 404, code: 'not_found', message: 'This student is not one of your advisees.' });
    expect(id('panel-advisee-not-found')?.querySelector('h3')?.textContent).toBe('Student not found');
    expect(id('text-advisee-error')).toBeNull();
    expect(element.querySelector('.page-header')).toBeNull();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    id<HTMLButtonElement>('button-back-advising')!.click();
    expect(text(id('button-back-advising'))).toBe('Back to advising');
    expect(navigate).toHaveBeenCalledWith('/instructor/advising');
  });

  it('D79: 403 permission_disabled shows the sentence of View advisee records and Try again (Yara, 4 Dec 2026)', () => {
    const { id, fixture } = render({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' });
    expect(id('text-advisee-error')?.textContent).toBe('Viewing advisee records is turned off by the University Admin.');
    expect(id('panel-advisee-not-found')).toBeNull();
    id<HTMLButtonElement>('button-advisee-retry')!.click();
    fixture.detectChanges();
    expect(requested).toEqual(['1', '1']);
  });

  it('another error shows the general message', () => {
    expect(render({ status: 500, code: 'server_error', message: 'x' }).id('text-advisee-error')?.textContent).toBe(ADVISEE_LOAD_ERROR);
  });

  it('a 403 forbidden keeps the API message', () => {
    expect(render({ status: 403, code: 'forbidden', message: 'Instructors only.' }).id('text-advisee-error')?.textContent).toBe('Instructors only.');
  });

  it('F7: the deprived tag on a current course from the API flag; previous letters follow passed', () => {
    const record = adviseeRecordSample();
    record.previousTerms[0].courses[0] = { ...record.previousTerms[0].courses[0], letter: 'D', passed: false };
    const { id } = render(record);
    const rows = [...id('panel-advisee-current-courses')!.querySelectorAll('tbody tr')];
    expect(rows.map((row) => row.querySelector('[data-testid="tag-deprived"]')?.textContent?.trim() ?? null)).toEqual([null, DEPRIVED_TEXT, null]);
    const failed = id('text-advisee-letter-CS 101')!;
    expect([failed.textContent, failed.classList.contains('grade-letter-failed'), failed.getAttribute('title')]).toEqual(['D', true, 'Failed']);
    expect(id('text-advisee-letter-CS 210')!.classList.contains('grade-letter-failed')).toBe(false);
  });
});
