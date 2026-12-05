import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { CLOCK } from '../../../core/clock';
import { StudentDashboard } from '../../../models';
import { StudentService } from '../student.service';
import { ACTIVITY_ROWS, DASHBOARD_LOAD_ERROR, RING_DELAY_MS, StudentDashboardPage } from './student-dashboard.page';

function sample(): StudentDashboard {
  return {
    student: { nameEn: 'Mariam Khaled Hassan', level: 'Junior', departmentName: 'Information Systems', collegeCode: 'FCAI', collegeNameEn: 'Faculty of Computers & Artificial Intelligence' },
    term: { academicYear: '2026/2027', termName: 'First' },
    metrics: {
      cumulativeGPA: 3.47,
      gpaChange: 0.18,
      attendancePercent: 91,
      registeredCourses: 6,
      creditsEarned: 72,
      graduationCredits: 132,
      nextExam: { examType: 'Midterm', examDate: '2026-11-12', startTime: '09:00:00', courseCode: 'IS 301', courseName: 'Database Systems', roomCode: 'Main Hall 2', deprived: false },
    },
    today: [{ startTime: '09:00:00', endTime: '12:00:00', courseCode: 'CS 315', courseName: 'Operating Systems', activityType: 'Lecture', instructorName: 'Dr. Amr Nassar', roomCode: 'CS-118', isNow: true }],
    nextClass: { day: 'Tue', isTomorrow: true, startTime: '13:00:00', endTime: '15:00:00', courseCode: 'CS 315', courseName: 'Operating Systems', activityType: 'Lab', instructorName: 'Eng. Mai Samir', roomCode: 'CS-L2' },
    advisor: { name: 'Dr. Amr Nassar', note: "Let's review your elective choices before registration closes on 20 October." },
    activity: [
      { type: 'RegistrationSaved', title: 'Registration saved', detail: '6 courses · 18 credit hours · waiting for advisor approval', occurredAt: new Date(2026, 9, 12, 9, 14).toISOString() },
      { type: 'ExamsPublished', title: 'Exam schedule published', detail: 'Midterms start 14 November 2026', occurredAt: new Date(2026, 9, 12, 8, 30).toISOString() },
      { type: 'ResultsPublished', title: 'Second Term 2025/2026 results published', detail: 'Semester GPA 3.52', occurredAt: new Date(2026, 8, 15, 10, 0).toISOString() },
    ],
  };
}

describe('StudentDashboardPage', () => {
  let response: () => Observable<StudentDashboard>;
  let calls: number;

  function render(data: StudentDashboard | 'error' = sample(), hour = 10) {
    calls = 0;
    response = () => {
      calls++;
      return data === 'error' ? throwError(() => ({ status: 500, code: 'unexpected_response', message: 'x' })) : of(data);
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: StudentService, useValue: { dashboard: () => response() } },
        { provide: CLOCK, useValue: () => new Date(2026, 9, 12, hour, 5) },
      ],
    });
    const fixture = TestBed.createComponent(StudentDashboardPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = (selector: string) => element.querySelector(selector);
    const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    return { fixture, element, q, text };
  }

  afterEach(() => {
    vi.useRealTimers();
    delete (window as { matchMedia?: unknown }).matchMedia;
  });

  it('shows the hero with the college images, date line, greeting and subtitle', () => {
    const { q, text } = render();
    expect(text('.hu-hero-date')).toBe('Monday, 12 October 2026 · 2026/2027 · First Term');
    expect(text('.hu-hero h1')).toBe('Good morning, Mariam');
    expect(text('.hu-hero-sub')).toBe('Junior · Information Systems · Faculty of Computers & Artificial Intelligence');
    expect(q('.hu-hero-logo')?.getAttribute('src')).toBe('/img/logo-fcai.png');
    expect((q('.hu-hero-photo') as HTMLElement).style.backgroundImage).toContain('/img/fcai.jpg');
    expect(q('[data-testid="student-hero"]')).not.toBeNull();
  });

  it('uses the time of day for the greeting', () => {
    expect(render(sample(), 19).text('.hu-hero h1')).toBe('Good evening, Mariam');
  });

  it('"Now in class" button with the live dot opens the schedule', () => {
    const { q, text } = render();
    expect(text('[data-testid="button-next-class"]')).toBe('Now in classOperating Systems · CS 315Lecture · 09:00–12:00 · Room CS-118');
    expect(q('[data-testid="button-next-class"] .hu-live')).not.toBeNull();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (q('[data-testid="button-next-class"]') as HTMLButtonElement).click();
    expect(navigate).toHaveBeenCalledWith('/student/schedule');
  });

  it('"Next class" without the live dot when no class is in progress', () => {
    const data = sample();
    data.today = [];
    const { q, text } = render(data);
    expect(text('[data-testid="button-next-class"] small')).toBe('Next class');
    expect(text('[data-testid="button-next-class"] span:not(.hu-live)')).toBe('Lab · 13:00–15:00 · Room CS-L2');
    expect(q('.hu-live')).toBeNull();
  });

  it('has no hero button when there is no class at all', () => {
    const data = sample();
    data.today = [];
    data.nextClass = null;
    expect(render(data).q('[data-testid="button-next-class"]')).toBeNull();
  });

  it('shows the four stat cards with notes and bars', () => {
    const { q, text } = render();
    expect(text('[data-testid="metric-current-gpa"] .hu-stat-note')).toBe('Up 0.18 from last term');
    expect(text('[data-testid="metric-current-gpa"] small')).toBe('/ 4.00');
    expect((q('[data-testid="metric-current-gpa"] .hu-stat-bar i') as HTMLElement).style.width).toBe('86.75%');
    expect(text('[data-testid="metric-attendance"] .hu-stat-note')).toBe('Across 6 registered courses');
    expect(text('[data-testid="metric-credits-earned"] small')).toBe('/ 132');
    expect(text('[data-testid="metric-credits-earned"] .hu-stat-note')).toBe('60 credits to graduation');
    expect(text('[data-testid="metric-next-exam"] .hu-stat-value')).toBe('12 Nov');
    expect(text('[data-testid="metric-next-exam"] .hu-stat-note')).toBe('Database Systems · Main Hall 2');
  });

  it('shows the API values (count-up skipped with reduced motion)', () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: () => ({ matches: true }) });
    const { fixture, text } = render();
    fixture.detectChanges();
    expect(text('[data-testid="metric-current-gpa"] .hu-stat-value')).toBe('3.47 / 4.00');
    expect(text('[data-testid="metric-attendance"] .hu-stat-value')).toBe('91%');
    expect(text('[data-testid="metric-credits-earned"] .hu-stat-value')).toBe('72 / 132');
  });

  it('F3.2b: shows "0%" and an empty bar when attendancePercent is 0 (no session recorded yet)', () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: () => ({ matches: true }) });
    const data = sample();
    data.metrics.attendancePercent = 0;
    const { fixture, q, text } = render(data);
    fixture.detectChanges();
    expect(text('[data-testid="metric-attendance"] .hu-stat-value')).toBe('0%');
    expect((q('[data-testid="metric-attendance"] .hu-stat-bar i') as HTMLElement).style.width).toBe('0%');
  });

  it('F3.2b: the count-up also ends on "0%" when attendancePercent is 0', () => {
    vi.useFakeTimers();
    const data = sample();
    data.metrics.attendancePercent = 0;
    const { fixture, text } = render(data);
    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(text('[data-testid="metric-attendance"] .hu-stat-value')).toBe('0%');
  });

  it('F9 (A1, #1): a Freshman with no GPA and no change shows "—", no "/ 4.00", no change note and an empty bar', () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: () => ({ matches: true }) });
    const data = sample();
    (data.metrics as { cumulativeGPA: number | null }).cumulativeGPA = null;
    data.metrics.gpaChange = null;
    const { fixture, q, text } = render(data);
    fixture.detectChanges();
    expect(q('[data-testid="page-error"]')).toBeNull();
    expect(text('[data-testid="metric-current-gpa"] .hu-stat-value')).toBe('—');
    expect(q('[data-testid="metric-current-gpa"] small')).toBeNull();
    expect(text('[data-testid="metric-current-gpa"] .hu-stat-note')).toBe('');
    expect((q('[data-testid="metric-current-gpa"] .hu-stat-bar i') as HTMLElement).style.width).toBe('0%');
    expect(text('[data-testid="metric-attendance"] .hu-stat-value')).toBe('91%');
  });

  it('F9 (A1): a GPA with a null change keeps the GPA and says "First term on record"', () => {
    const data = sample();
    data.metrics.gpaChange = null;
    expect(render(data).text('[data-testid="metric-current-gpa"] .hu-stat-note')).toBe('First term on record');
  });

  it('F9 (A9, #8): attendance null (permission off) shows "—", no "Across N courses" line and an empty bar', () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: () => ({ matches: true }) });
    const data = sample();
    data.metrics.attendancePercent = null;
    const { fixture, q, text } = render(data);
    fixture.detectChanges();
    expect(text('[data-testid="metric-attendance"] .hu-stat-value')).toBe('—');
    expect(text('[data-testid="metric-attendance"] .hu-stat-note')).toBe('');
    expect((q('[data-testid="metric-attendance"] .hu-stat-bar i') as HTMLElement).style.width).toBe('0%');
    expect(text('[data-testid="metric-attendance"] .hu-stat-label')).toBe('Attendance');
    expect(q('[data-testid="metric-attendance"] .hu-stat-icon')).not.toBeNull();
  });

  it('F9 (A9): a normal attendance value keeps the number and the courses line', () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, writable: true, value: () => ({ matches: true }) });
    const data = sample();
    data.metrics.attendancePercent = 87.6;
    const { fixture, text } = render(data);
    fixture.detectChanges();
    expect(text('[data-testid="metric-attendance"] .hu-stat-value')).toBe('88%');
    expect(text('[data-testid="metric-attendance"] .hu-stat-note')).toBe('Across 6 registered courses');
  });

  it('shows "None" when there is no published exam', () => {
    const data = sample();
    data.metrics.nextExam = null;
    const { text } = render(data);
    expect(text('[data-testid="metric-next-exam"] .hu-stat-value')).toBe('None');
    expect(text('[data-testid="metric-next-exam"] .hu-stat-note')).toBe('No published exam yet');
  });

  it('shows the Today timeline: in progress row and the tomorrow row', () => {
    const { element, text } = render();
    expect(text('.hu-dash-grid .eyebrow')).toBe('Monday');
    const rows = Array.from(element.querySelectorAll('.hu-timeline .hu-class'));
    expect(rows.length).toBe(2);
    expect(rows[0].classList.contains('now')).toBe(true);
    expect(rows[0].querySelector('.hu-class-time')?.textContent).toBe('09:00until 12:00');
    expect(rows[0].querySelector('.hu-tag')?.textContent).toBe('In progress');
    expect(rows[0].querySelector('.hu-class-body small')?.textContent).toBe('CS 315 · Lecture · Dr. Amr Nassar · Room CS-118');
    expect(rows[1].querySelector('.hu-class-time')?.textContent).toBe('Tue13:00–15:00');
    expect(rows[1].querySelector('.hu-tag')?.textContent).toBe('Tomorrow');
    expect(element.textContent).not.toContain('Advising meeting');
  });

  it('uses "Later today" and the full weekday name when not tomorrow', () => {
    const data = sample();
    data.today = [{ ...data.today[0], isNow: false }];
    data.nextClass = { ...data.nextClass!, isTomorrow: false, day: 'Thu' };
    const rows = Array.from(render(data).element.querySelectorAll('.hu-timeline .hu-class'));
    expect(rows[0].classList.contains('now')).toBe(false);
    expect(rows[0].querySelector('.hu-tag')?.textContent).toBe('Later today');
    expect(rows[1].querySelector('.hu-tag')?.textContent).toBe('Thursday');
  });

  it('fills the degree ring after 250 ms and shows the legend without "Expected graduation"', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { fixture, q, text, element } = render();
    const circle = () => q('[data-testid="ring-degree"]')!;
    const circumference = 2 * Math.PI * 58;
    expect(Number(circle().getAttribute('stroke-dashoffset'))).toBeCloseTo(circumference);
    vi.advanceTimersByTime(RING_DELAY_MS);
    fixture.detectChanges();
    expect(Number(circle().getAttribute('stroke-dashoffset'))).toBeCloseTo(circumference * 0.45);
    expect(text('[data-testid="text-degree-percent"]')).toBe('55%');
    expect(text('.hu-arc-copy')).toBe('72 credits earned60 credits remaining');
    expect(element.textContent).not.toContain('Expected graduation');
  });

  it('shows the advisor box, and hides it when there is no advisor note', () => {
    const shown = render();
    expect(shown.text('[data-testid="advisor-note"] .avatar')).toBe('AN');
    expect(shown.text('[data-testid="advisor-note"] strong')).toBe('Dr. Amr Nassar');
    TestBed.resetTestingModule();
    const data = sample();
    data.advisor = null;
    expect(render(data).q('.hu-advisor')).toBeNull();
  });

  it('shows the advisor name without a note line when the advisor wrote no note', () => {
    const data = sample();
    data.advisor = { name: 'Dr. Amr Nassar', note: null };
    const { q, text } = render(data);
    expect(q('[data-testid="advisor-note"]')).not.toBeNull();
    expect(text('[data-testid="advisor-note"] strong')).toBe('Dr. Amr Nassar');
    expect(text('[data-testid="advisor-note"] .avatar')).toBe('AN');
    expect(q('[data-testid="advisor-note"] p')).toBeNull();
    expect(q('[data-testid="advisor-note"] small')).toBeNull();
    expect(q('[data-testid="text-advisor-note"]')).toBeNull();
  });

  it('F2.6 (B7): shows the first three rows of the full list, newest first as sent (several ResultsPublished items)', () => {
    const data = sample();
    const at = new Date(2026, 8, 15, 10, 0).toISOString();
    data.activity = [
      data.activity[0],
      { type: 'ResultsPublished', title: 'IS 301 results published', detail: 'Database Systems', occurredAt: at },
      { type: 'ResultsPublished', title: 'CS 315 results published', detail: 'Operating Systems', occurredAt: at },
      { type: 'ResultsPublished', title: 'IS 320 results published', detail: 'Systems Analysis & Design', occurredAt: at },
    ];
    const rows = Array.from(render(data).element.querySelectorAll('.hu-activity-row'));
    expect(ACTIVITY_ROWS).toBe(3);
    expect(rows.length).toBe(3);
    expect(rows.map((row) => row.querySelector('span')?.className)).toEqual(['ok-mark', 'sun-mark', 'sun-mark']);
    expect(rows.map((row) => row.querySelector('strong')?.textContent)).toEqual(['Registration saved', 'IS 301 results published', 'CS 315 results published']);
  });

  it('shows the three activity rows with icons by type and time labels', () => {
    const { element } = render();
    const rows = Array.from(element.querySelectorAll('.hu-activity-row'));
    expect(rows.map((row) => row.querySelector('span')?.className)).toEqual(['ok-mark', 'sea-mark', 'sun-mark']);
    expect(rows.map((row) => row.querySelector('time')?.textContent)).toEqual(['09:14', '08:30', '15 Sep 2026']);
  });

  it('shows the empty states with no classes and no activity', () => {
    const data = sample();
    data.today = [];
    data.nextClass = null;
    data.activity = [];
    const { element } = render(data);
    const headings = Array.from(element.querySelectorAll('.empty-state h3')).map((item) => item.textContent);
    expect(headings).toEqual(['No classes today', 'No recent activity']);
    expect(element.querySelector('.hu-timeline')).toBeNull();
  });

  it('shows the load error with Try again, which loads again', () => {
    const { fixture, q, text } = render('error');
    expect(text('[data-testid="text-dashboard-error"]')).toBe(DASHBOARD_LOAD_ERROR);
    expect(q('.hu-hero')).toBeNull();
    response = () => of(sample());
    (q('[data-testid="button-dashboard-retry"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(q('[data-testid="text-dashboard-error"]')).toBeNull();
    expect(q('.hu-hero')).not.toBeNull();
  });
});
