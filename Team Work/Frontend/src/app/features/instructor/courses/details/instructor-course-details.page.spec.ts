import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { InstructorCourseDetails } from '../../../../models';
import { InstructorService } from '../../instructor.service';
import { courseDetailsSample, rosterStudent } from '../../instructor.testing';
import { DEPRIVED_TEXT } from '../../../../shared/deprived-tag/deprived-tag';
import { COURSE_LOAD_ERROR, InstructorCourseDetailsPage, NO_MATCH_TEXT, NO_STUDENTS_TEXT } from './instructor-course-details.page';

type Answer = InstructorCourseDetails | { status: number; code: string; message: string };

describe('InstructorCourseDetailsPage', () => {
  let requested: string[];

  function render(answer: Answer = courseDetailsSample()) {
    requested = [];
    const params = new BehaviorSubject(convertToParamMap({ id: '301' }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: params } },
        {
          provide: InstructorService,
          useValue: {
            course: (id: string) => {
              requested.push(id);
              return 'course' in answer ? of(answer) : throwError(() => answer);
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorCourseDetailsPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    const rows = (panel: string) => [...id(panel)!.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => text(cell)));
    const search = (value: string) => {
      const input = id<HTMLInputElement>('input-roster-search')!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const pickGroup = (value: string) => {
      const select = id<HTMLSelectElement>('select-roster-group')!;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    return { fixture, element, id, text, rows, search, pickGroup, params };
  }

  it('loads the offering of the route id (D27) and shows the prototype heading', () => {
    const { element } = render();
    expect(requested).toEqual(['301']);
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('My courses · IS 301');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Database Systems');
    expect(element.querySelector('.page-description')?.textContent).toBe('Junior · Information Systems');
  });

  it('shows the four metric cards from the API values', () => {
    const { element, text } = render();
    const cards = [...element.querySelectorAll('.metrics-grid.stat-grid .metric-card')].map((card) => [card.querySelector('p')?.textContent, card.querySelector('small')?.textContent]);
    expect(cards).toEqual([
      ['Course code', 'Information Systems'],
      ['Credit hours', 'Junior level'],
      ['Lecture', 'Until 12:00 · CS-204'],
      ['Enrolled', 'Registered students'],
    ]);
    expect(text(element.querySelector('[data-testid="metric-enrolled"] small'))).toBe('Registered students');
  });

  it('shows the meetings table: the lecture, then one row per group, with the API counts', () => {
    const { id, rows } = render();
    expect(id('panel-course-meetings')!.querySelector('h2')?.textContent).toBe('Lecture and section groups');
    expect(rows('panel-course-meetings')).toEqual([
      ['Lecture', 'Sun 09:00–12:00', 'CS-204', 'Dr. Amr Nassar', '3'],
      ['Section 1', 'Tue 13:00–15:00', 'CS-220', 'Eng. Nour Ashraf', '2'],
      ['Section 2', 'Thu 13:00–15:00', 'CS-221', 'Eng. Nour Ashraf', '1'],
    ]);
  });

  it('shows the roster: General Division, dashes for null GPA and attendance, and pills from the API status (D45)', () => {
    const sample = courseDetailsSample();
    sample.students.push(rosterStudent({ studentID: 2009, loginID: 'ST-2022-1027', nameEn: 'Omar Adel Fouad', level: 'Sophomore', departmentName: null, groupNumber: 2, attendancePercent: 60, attendanceStatus: 'Good' }));
    const { id, rows } = render(sample);
    expect(rows('panel-course-roster')).toEqual([
      ['Ahmed Tarek MansourST-2021-0655', 'Junior', 'Computer Science', 'Section 1', '3.88', '78%'],
      ['Mariam Khaled HassanST-2021-0842', 'Junior', 'Information Systems', 'Section 2', '3.47', '92%'],
      ['Youssef Ibrahim SalehST-2021-0587', 'Junior', 'Information Systems', 'Section 1', '—', '—'],
      ['Omar Adel FouadST-2022-1027', 'Sophomore', 'General Division', 'Section 2', '3.47', '60%'],
    ]);
    const panel = id('panel-course-roster')!;
    expect(panel.querySelector('[data-testid="row-roster-ST-2021-0655"] .status-pill')?.classList.contains('status-warn')).toBe(true);
    expect(panel.querySelector('[data-testid="row-roster-ST-2021-0587"] .status-pill')).toBeNull();
    expect(panel.querySelector('[data-testid="row-roster-ST-2022-1027"] .status-pill')?.classList.contains('status-active')).toBe(true);
    expect(panel.querySelector('thead')?.textContent).toContain('Section');
  });

  it('searches by name or Student ID and filters by group; the count reads "{shown} of {total}"', () => {
    const { id, text, rows, search, pickGroup } = render();
    expect(text(id('text-roster-count'))).toBe('3 of 3');
    expect([...id<HTMLSelectElement>('select-roster-group')!.options].map((option) => option.textContent)).toEqual(['All section groups', 'Section 1', 'Section 2']);
    pickGroup('1');
    expect(rows('panel-course-roster').map((row) => row[0])).toEqual(['Ahmed Tarek MansourST-2021-0655', 'Youssef Ibrahim SalehST-2021-0587']);
    expect(text(id('text-roster-count'))).toBe('2 of 3');
    search('0587');
    expect(text(id('text-roster-count'))).toBe('1 of 3');
    search('mariam');
    expect(rows('panel-course-roster')).toEqual([]);
    expect(text(id('panel-course-roster')!.querySelector('.empty-state p'))).toBe(NO_MATCH_TEXT);
    pickGroup('all');
    expect(text(id('text-roster-count'))).toBe('1 of 3');
  });

  it('a course with no groups: only the Lecture row, no group select, a dash in the group column', () => {
    const sample = courseDetailsSample({ groupType: null, groups: [], students: [rosterStudent({ groupNumber: null })], enrolledCount: 1 });
    const { id, rows, element } = render(sample);
    expect(rows('panel-course-meetings').length).toBe(1);
    expect(id('panel-course-meetings')!.querySelector('h2')?.textContent).toBe('Lecture');
    expect(id('select-roster-group')).toBeNull();
    expect(rows('panel-course-roster')[0][3]).toBe('—');
    expect(element.querySelector('.page-description')?.textContent).toBe('Junior · Information Systems');
  });

  it('a general course: the description is just the level and the code card detail is a dash', () => {
    const sample = courseDetailsSample();
    sample.course.departmentName = null;
    const { element } = render(sample);
    expect(element.querySelector('.page-description')?.textContent).toBe('Junior');
    expect(element.querySelector('[data-testid="metric-course-code"] small')?.textContent).toBe('—');
  });

  it('shows the empty roster state when nobody is enrolled (not in the prototype)', () => {
    const { id, text } = render(courseDetailsSample({ students: [], enrolledCount: 0 }));
    expect(text(id('text-roster-count'))).toBe('0 of 0');
    expect(text(id('panel-course-roster')!.querySelector('.empty-state p'))).toBe(NO_STUDENTS_TEXT);
  });

  it('404: "Course not found" with "Back to courses", which returns to the list', () => {
    const { id, text } = render({ status: 404, code: 'not_found', message: 'x' });
    expect(text(id('panel-course-not-found')!.querySelector('h3'))).toBe('Course not found');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    id<HTMLButtonElement>('button-back-to-courses')!.click();
    expect(navigate).toHaveBeenCalledWith('/instructor/courses');
  });

  it('"Back to courses" in the heading returns to the list', () => {
    const { id } = render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    id<HTMLButtonElement>('button-back-to-courses')!.click();
    expect(navigate).toHaveBeenCalledWith('/instructor/courses');
  });

  it('another error shows the error state with "Try again"', () => {
    const { fixture, id, text } = render({ status: 500, code: 'server_error', message: 'x' });
    expect(text(id('text-course-error'))).toBe(COURSE_LOAD_ERROR);
    id<HTMLButtonElement>('button-course-retry')!.click();
    fixture.detectChanges();
    expect(requested).toEqual(['301', '301']);
  });

  it('a new route id loads that offering and clears the filters', () => {
    const { fixture, params, search, id } = render();
    search('x');
    params.next(convertToParamMap({ id: '315' }));
    fixture.detectChanges();
    expect(requested).toEqual(['301', '315']);
    expect(id<HTMLInputElement>('input-roster-search')!.value).toBe('');
  });

  it('F7: the deprived tag in the attendance cell from the API flag', () => {
    const sample = courseDetailsSample();
    sample.students[0] = { ...sample.students[0], deprived: true };
    const { id } = render(sample);
    const tags = [...id('panel-course-roster')!.querySelectorAll('[data-testid="tag-deprived"]')];
    expect(tags.map((tag) => tag.textContent?.trim())).toEqual([DEPRIVED_TEXT]);
    expect(tags[0].closest('tr')?.getAttribute('data-testid')).toBe('row-roster-' + sample.students[0].loginID);
  });
});
