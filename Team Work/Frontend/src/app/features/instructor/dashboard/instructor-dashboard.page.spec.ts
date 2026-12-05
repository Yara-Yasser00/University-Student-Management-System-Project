import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CLOCK } from '../../../core/clock';
import { InstructorDashboard } from '../../../models';
import { InstructorService } from '../instructor.service';
import { dashboardSample } from '../instructor.testing';
import { INSTRUCTOR_DASHBOARD_LOAD_ERROR, InstructorDashboardPage } from './instructor-dashboard.page';

describe('InstructorDashboardPage', () => {
  let calls: number;

  function render(data: InstructorDashboard | 'error' = dashboardSample(), hour = 10) {
    calls = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: InstructorService,
          useValue: {
            dashboard: () => {
              calls++;
              return data === 'error' ? throwError(() => ({ status: 500, code: 'server_error', message: 'x' })) : of(data);
            },
          },
        },
        { provide: CLOCK, useValue: () => new Date(2026, 9, 12, hour, 5) },
      ],
    });
    const fixture = TestBed.createComponent(InstructorDashboardPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = (selector: string) => element.querySelector(selector);
    const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    return { fixture, element, q, text };
  }

  it('shows the hero: college images, real date and term, greeting with the title (D66), subtitle', () => {
    const { q, text } = render();
    expect(text('.hu-hero-date')).toBe('Monday, 12 October 2026 · 2026/2027 · First Term');
    expect(text('.hu-hero h1')).toBe('Good morning, Dr. Amr');
    expect(text('.hu-hero-sub')).toBe('Associate Professor · Information Systems · Faculty of Computers & Artificial Intelligence');
    expect(q('.hu-hero-logo')?.getAttribute('src')).toBe('/img/logo-fcai.png');
    expect(q('[data-testid="instructor-hero"]')).not.toBeNull();
  });

  it('D67: the hero button reads "Now in class" and opens attendance', () => {
    const { text, q, fixture } = render();
    expect(text('[data-testid="button-instructor-quick-add"]')).toBe('Now in classOperating Systems · CS 31509:00–12:00 · Room CS-118 · Take attendance');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (q('[data-testid="button-instructor-quick-add"]') as HTMLElement).click();
    expect(navigate).toHaveBeenCalledWith('/instructor/attendance');
    fixture.destroy();
  });

  it('D67: "Next lecture" when no lecture is in progress', () => {
    const data = dashboardSample();
    data.today = data.today.map((item) => ({ ...item, isNow: false }));
    expect(render(data).text('[data-testid="button-instructor-quick-add"] small')).toBe('Next lecture');
  });

  it('D67: no lecture today: the hero action and the empty state', () => {
    const { text, q } = render(dashboardSample({ today: [] }));
    expect(text('[data-testid="button-instructor-quick-add"]')).toBe('No lectures todayOpen attendanceRecord attendance');
    expect(text('[data-testid="panel-instructor-today"] .empty-state h3')).toBe('No lectures today');
    expect(text('[data-testid="panel-instructor-today"] .status-pill')).toBe('0 lectures');
    expect(q('.today-class')).toBeNull();
  });

  it('shows the four metric cards with the prototype tones', () => {
    const { element } = render();
    const cards = [...element.querySelectorAll('.metrics-grid.stat-grid .metric-card')];
    expect(cards.map((card) => card.className.replace('metric-card ', ''))).toEqual(['tone-teal', 'tone-gold', 'tone-coral', 'tone-navy']);
    expect(cards.map((card) => [card.querySelector('p')?.textContent, card.querySelector('small')?.textContent])).toEqual([
      ['Active courses', 'IS 301 · CS 315 · IS 320 · IS 215 · IS 410'],
      ['Advisees', '7 need a follow-up'],
      ['Pending grades', 'Missing entries in 3 courses'],
      ['Next lecture', 'File Organization · CS-112'],
    ]);
  });

  it('the Next lecture card with no lecture left', () => {
    const data = dashboardSample();
    data.metrics.nextLecture = null;
    expect(render(data).text('[data-testid="metric-next-lecture"] small')).toBe('No more lectures today');
  });

  it('D67: the Today panel follows the real clock; the lecture in progress has the Now pill', () => {
    const { text, element } = render();
    expect(text('[data-testid="panel-instructor-today"] h2')).toBe('Monday lectures');
    expect(text('[data-testid="panel-instructor-today"] .status-pill')).toBe('2 lectures');
    const rows = [...element.querySelectorAll('.today-class')];
    expect(rows[0].classList).toContain('current');
    expect(rows[0].querySelector('.now-pill')?.textContent).toBe('Now');
    expect(rows[1].querySelector('.now-pill')).toBeNull();
    expect(rows[1].textContent?.replace(/\s+/g, ' ').trim()).toBe('12:0015:00File OrganizationIS 215 · Sophomore · 8 students · CS-112');
  });

  it('D72: the pill reads "1 lecture" with one lecture', () => {
    expect(render(dashboardSample({ today: [dashboardSample().today[0]] })).text('[data-testid="panel-instructor-today"] .status-pill')).toBe('1 lecture');
  });

  it('shows the pulse rows and opens the advising list', () => {
    const { element, q, fixture } = render();
    const pulse = [...element.querySelectorAll('.instructor-pulse .pulse-row')];
    expect(pulse.map((row) => row.textContent)).toEqual(['7Attendance below 80%', '0Cumulative GPA below 2.50', '2Not registered this term']);
    expect(pulse.map((row) => ['pulse-danger', 'pulse-warn', 'pulse-neutral'].find((name) => row.classList.contains(name)))).toEqual(['pulse-danger', 'pulse-warn', 'pulse-neutral']);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    (q('[data-testid="button-view-advisees"]') as HTMLElement).click();
    expect(navigate).toHaveBeenCalledWith('/instructor/advising');
    fixture.destroy();
  });

  it('D68: the exams table with the eyebrow from the nearest exam', () => {
    const { text, element } = render();
    expect(text('[data-testid="panel-instructor-exams"] .eyebrow')).toBe('Midterm period');
    const rows = [...element.querySelectorAll('.instructor-table tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent?.trim()));
    expect(rows[0]).toEqual(['Thu, 12 Nov 2026', 'IS 301 Database Systems', 'Junior', '09:00–11:00', 'Main Hall 2']);
  });

  it('D68: no exam: "Exam schedule" and the empty state', () => {
    const { text, q } = render(dashboardSample({ upcomingExams: [] }));
    expect(text('[data-testid="panel-instructor-exams"] .eyebrow')).toBe('Exam schedule');
    expect(text('[data-testid="panel-instructor-exams"] .empty-state h3')).toBe('No upcoming exams');
    expect(q('.instructor-table')).toBeNull();
  });

  it('shows the error state with Try again', () => {
    const { text, q, fixture } = render('error');
    expect(text('[data-testid="text-instructor-dashboard-error"]')).toBe(INSTRUCTOR_DASHBOARD_LOAD_ERROR);
    (q('[data-testid="button-instructor-dashboard-retry"]') as HTMLElement).click();
    fixture.detectChanges();
    expect(calls).toBe(2);
  });
});
