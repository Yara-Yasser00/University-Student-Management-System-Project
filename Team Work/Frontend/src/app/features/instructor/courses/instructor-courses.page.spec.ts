import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { InstructorCourseList } from '../../../models';
import { InstructorService } from '../instructor.service';
import { courseListSample, courseSummary } from '../instructor.testing';
import { COURSES_LOAD_ERROR, InstructorCoursesPage, NO_COURSES_TEXT } from './instructor-courses.page';

describe('InstructorCoursesPage', () => {
  let calls: number;

  function render(answer: InstructorCourseList | { status: number; code: string; message: string } = courseListSample()) {
    calls = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: InstructorService,
          useValue: {
            courses: () => {
              calls++;
              return 'courses' in answer ? of(answer) : throwError(() => answer);
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorCoursesPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    return { fixture, element, id, text };
  }

  it('shows the prototype heading with the term label', () => {
    const { element } = render();
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term · Teaching load');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('My Courses');
    expect(element.querySelector('.page-description')?.textContent).toBe('Courses you lecture this term. Sections and labs are run by teaching assistants.');
  });

  it('shows one card per course, in the API order, with the API numbers', () => {
    const { element, id, text } = render();
    expect([...element.querySelectorAll('.instructor-course-grid .ins-course-card')].map((card) => card.querySelector('.ins-code')?.textContent)).toEqual(['CS 315', 'IS 215', 'IS 301', 'IS 410']);
    const card = id('card-course-IS-301')!;
    expect(card.querySelector('.level-chip')?.className).toBe('level-chip');
    expect(card.querySelector('.level-chip')?.textContent).toBe('Junior');
    expect(card.querySelector('h2')?.textContent).toBe('Database Systems');
    expect(card.querySelector('.ins-muted')?.textContent).toBe('Information Systems');
    expect([...card.querySelectorAll('.ins-course-stats div')].map((stat) => text(stat))).toEqual(['16Students', '3Credit hours', '88%Attendance']);
    expect([...card.querySelectorAll('.ins-meetings li')].map((item) => text(item))).toEqual(['LectureSun 09:00–12:00 · CS-204', 'Sections2 groups · Eng. Nour Ashraf']);
    expect(text(id('button-open-course-IS-301'))).toBe('Open details');
  });

  it('says "1 group" for one group and "Labs" for a lab course', () => {
    const { id, text } = render();
    expect(text(id('card-course-IS-410')!.querySelectorAll('.ins-meetings li')[1])).toBe('Sections1 group · Eng. Nour Ashraf');
    expect(text(id('card-course-CS-315')!.querySelectorAll('.ins-meetings li')[1])).toBe('Labs2 groups · Eng. Karim Fathy');
  });

  it('leaves out the department line when null, shows a dash for null attendance, and no groups line without groups', () => {
    const { id, text } = render(courseListSample({ courses: [courseSummary({ departmentName: null, attendancePercent: null, groupType: null, groupCount: 0, assistantName: null })] }));
    const card = id('card-course-IS-301')!;
    expect(card.querySelector('.ins-muted')).toBeNull();
    expect(text(card.querySelectorAll('.ins-course-stats div')[2])).toBe('—Attendance');
    expect(card.querySelectorAll('.ins-meetings li').length).toBe(1);
  });

  it('opens /instructor/courses/:offeringID with "Open details" (D27)', () => {
    const { id } = render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    id<HTMLButtonElement>('button-open-course-IS-301')!.click();
    expect(navigate).toHaveBeenCalledWith(['/instructor/courses', 301]);
  });

  it('shows the empty state when there is no course (not in the prototype)', () => {
    const { element } = render(courseListSample({ courses: [] }));
    expect(element.querySelector('.instructor-course-grid')).toBeNull();
    expect(element.querySelector('.empty-state p')?.textContent).toBe(NO_COURSES_TEXT);
  });

  it('shows the error state with "Try again", which loads again', () => {
    const { fixture, id } = render({ status: 500, code: 'server_error', message: 'x' });
    expect(id('text-courses-error')?.textContent?.trim()).toBe(COURSES_LOAD_ERROR);
    id<HTMLButtonElement>('button-courses-retry')!.click();
    fixture.detectChanges();
    expect(calls).toBe(2);
  });
});
