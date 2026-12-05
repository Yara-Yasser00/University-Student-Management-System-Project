import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { InstructorScheduleView } from '../../../models';
import { InstructorService } from '../instructor.service';
import { scheduleSample } from '../instructor.testing';
import { InstructorSchedulePage, NO_LECTURES_TEXT, SCHEDULE_LOAD_ERROR } from './instructor-schedule.page';

describe('InstructorSchedulePage', () => {
  let calls: number;

  function render(answer: InstructorScheduleView | { status: number; code: string; message: string } = scheduleSample()) {
    calls = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: InstructorService,
          useValue: {
            schedule: () => {
              calls++;
              return 'lectures' in answer ? of(answer) : throwError(() => answer);
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorSchedulePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    const list = () => {
      id<HTMLButtonElement>('button-schedule-list-view')!.click();
      fixture.detectChanges();
    };
    return { fixture, element, id, text, list };
  }

  it('shows the prototype heading, the view switch and the info strip with the rank label', () => {
    const { element, id, text } = render();
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term · Lectures only');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Teaching Schedule');
    expect(element.querySelector('.page-description')?.textContent).toBe('Your weekly lectures. Sections and labs are taught by teaching assistants.');
    expect(id('button-schedule-grid-view')?.getAttribute('aria-selected')).toBe('true');
    expect([...element.querySelectorAll('.student-info-strip .detail-item')].map((item) => text(item))).toEqual([
      'InstructorDr. Amr Nassar', 'Instructor IDINS-0048', 'DepartmentInformation Systems', 'Academic RankAssociate Professor',
    ]);
  });

  it('Grid View: six days, Saturday to Thursday, and each lecture on its day and hour', () => {
    const { element, id, text } = render();
    const rows = [...element.querySelectorAll('.student-day-row')];
    expect(rows.map((row) => row.querySelector('.student-day-label')?.textContent)).toEqual(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']);
    const monday = [...rows[2].querySelectorAll('.student-timetable-event')] as HTMLElement[];
    expect(monday.map((event) => [event.querySelector('strong')?.textContent, text(event.querySelector('span')), event.querySelector('small')?.textContent, event.style.left, event.style.width])).toEqual([
      ['Junior · Lecture', 'CS 315 – Operating Systems', 'CS-118 · 09:00–12:00', '10%', '30%'],
      ['Sophomore · Lecture', 'IS 215 – File Organization', 'CS-112 · 12:00–15:00', '40%', '30%'],
    ]);
    expect(monday[0].classList.contains('level-junior')).toBe(true);
    expect(monday[1].classList.contains('level-sophomore')).toBe(true);
    expect((rows[4].querySelector('.student-timetable-event') as HTMLElement).style.width).toBe('20%');
    expect(rows[0].querySelector('.student-timetable-event')).toBeNull();
    expect(text(id('text-timetable-note'))).toBe('5 lectures per week');
  });

  it('the legend lists Sophomore, Junior and Senior only (the prototype has no Freshman entry)', () => {
    const { id } = render();
    const legend = id('timetable-legend')!;
    expect(legend.classList.contains('level-legend')).toBe(true);
    expect([...legend.querySelectorAll('span')].map((item) => [item.textContent, item.className])).toEqual([
      ['Sophomore', 'legend-sophomore'], ['Junior', 'legend-junior'], ['Senior', 'legend-senior'],
    ]);
  });

  it('the phone agenda lists only the days with lectures, coloured by level', () => {
    const { element, text } = render();
    const days = [...element.querySelectorAll('.student-mobile-agenda section')];
    expect(days.map((day) => day.querySelector('h3')?.textContent)).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday']);
    const first = days[1].querySelector('.student-agenda-event')!;
    expect(first.classList.contains('level-junior')).toBe(true);
    expect([first.querySelector('strong')?.textContent, text(first.querySelector('span')), first.querySelector('small')?.textContent]).toEqual(['09:00–12:00 · Junior', 'CS 315 – Operating Systems', 'CS-118']);
  });

  it('"1 lecture per week" for one lecture (D72)', () => {
    const sample = scheduleSample();
    const { id, text } = render({ ...sample, lectures: [sample.lectures[0]] });
    expect(text(id('text-timetable-note'))).toBe('1 lecture per week');
  });

  it('List View: sorted by day and time, with the Day cell merged for Monday', () => {
    const { element, id, list } = render();
    list();
    expect(id('button-schedule-list-view')?.getAttribute('aria-selected')).toBe('true');
    const panel = id('schedule-list')!;
    expect(panel.querySelector('.eyebrow')?.textContent).toBe('2026/2027 · First Term');
    expect(panel.querySelector('h2')?.textContent).toBe('Lecture list');
    const rows = [...panel.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim()));
    expect(rows).toEqual([
      ['Sunday', '09:00–12:00', 'IS 301 Database Systems', 'Junior', 'Lecture', 'CS-204'],
      ['Monday', '09:00–12:00', 'CS 315 Operating Systems', 'Junior', 'Lecture', 'CS-118'],
      ['12:00–15:00', 'IS 215 File Organization', 'Sophomore', 'Lecture', 'CS-112'],
      ['Tuesday', '09:00–12:00', 'IS 320 Systems Analysis & Design', 'Junior', 'Lecture', 'CS-106'],
      ['Wednesday', '13:00–15:00', 'IS 410 Data Warehousing', 'Senior', 'Lecture', 'CS-204'],
    ]);
    expect(panel.querySelector('.student-merged-day')?.getAttribute('rowspan')).toBe('1');
    expect(panel.querySelectorAll('.student-merged-day')[1].getAttribute('rowspan')).toBe('2');
    expect(panel.querySelectorAll('tbody tr')[2].querySelector('.level-chip')?.className).toBe('level-chip level-sophomore');
    expect(element.querySelector('.student-timetable-board')).toBeNull();
  });

  it('no lectures: the empty state in the list and the agenda text (not in the prototype)', () => {
    const { element, id, list } = render(scheduleSample({ lectures: [] }));
    expect(element.querySelector('.student-mobile-agenda p')?.textContent).toBe(NO_LECTURES_TEXT);
    list();
    expect(id('schedule-list')!.querySelector('.empty-state p')?.textContent).toBe(NO_LECTURES_TEXT);
  });

  it('shows the error state with "Try again"', () => {
    const { fixture, id } = render({ status: 500, code: 'server_error', message: 'x' });
    expect(id('text-schedule-error')?.textContent?.trim()).toBe(SCHEDULE_LOAD_ERROR);
    id<HTMLButtonElement>('button-schedule-retry')!.click();
    fixture.detectChanges();
    expect(calls).toBe(2);
  });
});
