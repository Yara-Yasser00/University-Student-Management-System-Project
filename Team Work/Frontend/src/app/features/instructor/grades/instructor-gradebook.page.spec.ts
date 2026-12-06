import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { GradeLimits, GradeMarks, Gradebook, GradebookStatus, GradebookStudent, InstructorAttendanceCourses, SaveGradebookRequest, SubmitGradebookResult } from '../../../models';
import { DEPRIVED_TEXT } from '../../../shared/deprived-tag/deprived-tag';
import { GRADE_SCALE } from '../../student/results-exams.testing';
import { InstructorService } from '../instructor.service';
import { GRADEBOOK_LOAD_ERROR, GRADEBOOK_MESSAGES, InstructorGradebookPage, NO_GRADE_COURSES_TEXT } from './instructor-gradebook.page';

const TERM = { academicYear: '2026/2027', termName: 'First' as const };
const SCALE = GRADE_SCALE;
const WITH_PRACTICAL: GradeLimits = { attendance: 10, practical: 20, midterm: 10, oral: 10, final: 50 };
const NO_PRACTICAL: GradeLimits = { attendance: 10, practical: 0, midterm: 10, oral: 20, final: 60 };
const GRADUATION_PROJECT: GradeLimits = { attendance: 0, practical: 50, midterm: 0, oral: 50, final: 0 };

function coursesSample(): InstructorAttendanceCourses {
  const lecture = { day: 'Sun' as const, startTime: '09:00:00', endTime: '12:00:00', roomCode: 'CS-204' };
  return {
    term: TERM,
    courses: [
      { offeringID: 301, courseCode: 'IS 301', courseName: 'Database Systems', level: 'Junior', lecture, groupType: 'Section', groups: [] },
      { offeringID: 315, courseCode: 'CS 315', courseName: 'Operating Systems', level: 'Junior', lecture, groupType: 'Lab', groups: [] },
      { offeringID: 320, courseCode: 'IS 320', courseName: 'Systems Analysis & Design', level: 'Junior', lecture, groupType: 'Section', groups: [] },
      { offeringID: 410, courseCode: 'IS 410', courseName: 'Data Warehousing', level: 'Senior', lecture, groupType: 'Section', groups: [] },
      { offeringID: 500, courseCode: 'IS 500', courseName: 'Published Course', level: 'Senior', lecture, groupType: null, groups: [] },
    ],
  };
}

const marks = (values: (number | null)[]): GradeMarks => ({ attendance: values[0], practical: values[1], midterm: values[2], oral: values[3], final: values[4] });

function bookFor(offeringID: number): Gradebook {
  const status: Record<number, GradebookStatus> = { 301: 'Draft', 315: 'Returned', 320: 'Submitted', 410: 'Approved', 500: 'Published' };
  return {
    term: TERM,
    course: { offeringID, courseCode: `X ${offeringID}`, courseName: 'Course', level: 'Junior' },
    status: status[offeringID],
    returnReason: offeringID === 315 ? 'Please check the practical marks of group 2.' : null,
    groupType: offeringID === 500 ? null : 'Section',
    groups: offeringID === 500 ? [] : [{ groupNumber: 1 }, { groupNumber: 2 }],
    limits: { ...WITH_PRACTICAL },
    gradeScale: SCALE,
    students: ([
      { enrollmentID: 1, studentID: 11, loginID: 'ST-1', nameEn: 'Ahmed Tarek', groupNumber: 1, marks: marks([9, 18, 8, 8, 44]), letter: 'A−', passed: true, deprived: false },
      { enrollmentID: 2, studentID: 12, loginID: 'ST-2', nameEn: 'Farida Amr', groupNumber: 2, marks: marks([8, 15, null, 7, null]), letter: null, passed: null, deprived: false },
      { enrollmentID: 3, studentID: 13, loginID: 'ST-3', nameEn: 'Habiba Sherif', groupNumber: 1, marks: marks([7, 14, 8, null, null]), letter: null, passed: null, deprived: false },
    ] as GradebookStudent[]).map((student) => (offeringID === 500 ? { ...student, groupNumber: null } : student)),
  };
}

interface Options {
  book?: (offeringID: number) => Gradebook;
  courses?: InstructorAttendanceCourses | { status: number; code: string; message: string };
  save?: (offeringID: number, body: SaveGradebookRequest) => Observable<Gradebook>;
  submit?: (offeringID: number) => Observable<SubmitGradebookResult>;
}

describe('InstructorGradebookPage', () => {
  let saves: { offeringID: number; body: SaveGradebookRequest }[];
  let submits: number[];

  function render(options: Options = {}) {
    saves = [];
    submits = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: InstructorService,
          useValue: {
            attendanceCourses: () => {
              const answer = options.courses ?? coursesSample();
              return 'courses' in answer ? of(answer) : throwError(() => answer);
            },
            gradebook: (offeringID: number) => of((options.book ?? bookFor)(offeringID)),
            saveGradebook: (offeringID: number, body: SaveGradebookRequest) => {
              saves.push({ offeringID, body });
              if (options.save) return options.save(offeringID, body);
              const book = (options.book ?? bookFor)(offeringID);
              const byID = new Map(body.marks.map(({ enrollmentID, ...row }) => [enrollmentID, row]));
              return of({ ...book, students: book.students.map((student) => ({ ...student, marks: byID.get(student.enrollmentID) ?? student.marks })) });
            },
            submitGradebook: (offeringID: number) => {
              submits.push(offeringID);
              return options.submit ? options.submit(offeringID) : of({ status: 'Submitted' as const });
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorGradebookPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    const click = (testId: string) => {
      id(testId)!.click();
      fixture.detectChanges();
    };
    const select = (testId: string, value: string) => {
      const field = id<HTMLSelectElement>(testId)!;
      field.value = value;
      field.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };
    const type = (testId: string, value: string) => {
      const field = id<HTMLInputElement>(testId)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const names = () => [...element.querySelectorAll('.ins-grade-table tbody tr')].map((row) => row.querySelector('strong')?.textContent);
    return { fixture, element, id, text, click, select, type, names };
  }

  it('shows the prototype heading, the course select, the stepper and the note', () => {
    const { element, id, text } = render();
    expect(text(element.querySelector('.page-header .eyebrow'))).toBe('2026/2027 · First Term · IS 301');
    expect(text(element.querySelector('.page-header h1'))).toBe('Gradebook');
    expect(text(element.querySelector('.page-description'))).toBe('Enter grade components, save a draft, then submit the course to the College Admin for approval.');
    expect([...id<HTMLSelectElement>('select-grade-course')!.options].map((option) => option.textContent)).toContain('IS 301 · Database Systems (Junior)');
    expect([...element.querySelectorAll('.ins-steps li')].map((step) => [text(step), step.className])).toEqual([
      ['1Draft', 'current'], ['2Submitted', ''], ['3Approved', ''], ['4Published', ''],
    ]);
    expect(text(element.querySelector('.ins-steps-note'))).toBe('You save and submit. Approval and publishing are done by the College Admin.');
  });

  it('the table: headers with the API limits, student line, inputs with labels, Total and the API letter', () => {
    const { element, id, text } = render();
    expect([...element.querySelectorAll('.ins-grade-table thead th')].map((cell) => text(cell))).toEqual([
      'Student', 'Attendance/ 10', 'Practical/ 20', 'Midterm/ 10', 'Oral/ 10', 'Final/ 50', 'Total/ 100', 'Grade',
    ]);
    expect(text(element.querySelector('.ins-grade-table tbody .person-cell small'))).toBe('ST-1 · Section 1');
    const input = id<HTMLInputElement>('input-grade-midterm-ST-1')!;
    expect([input.value, input.getAttribute('aria-label'), input.min, input.max, input.disabled]).toEqual(['8', 'Midterm for Ahmed Tarek', '0', '10', false]);
    expect(text(id('text-total-ST-1'))).toBe('87');
    expect(text(id('text-letter-ST-1'))).toBe('A−');
    expect(text(id('text-total-ST-2'))).toBe('30');
    expect(text(id('text-letter-ST-2'))).toBe('—');
    expect(id('input-grade-final-ST-2')!.className).toContain('is-missing');
  });

  it('F7: the Total updates while typing; the letter is the API one and does not change until the API sends a new one', () => {
    const { id, text, type } = render();
    type('input-grade-midterm-ST-2', '8');
    type('input-grade-final-ST-2', '50');
    expect(text(id('text-total-ST-2'))).toBe('88');
    expect(text(id('text-letter-ST-2'))).toBe('—');
    type('input-grade-final-ST-1', '10');
    expect(text(id('text-total-ST-1'))).toBe('53');
    expect(text(id('text-letter-ST-1'))).toBe('A−');
  });

  it('one decimal place: the boxes take 7.5, the Total is rounded to one decimal (27.5, or 27 when whole)', () => {
    const { id, text, type } = render();
    expect(id<HTMLInputElement>('input-grade-final-ST-1')!.step).toBe('0.1');
    type('input-grade-final-ST-1', '27.5');
    expect(text(id('text-total-ST-1'))).toBe('70.5');
    type('input-grade-midterm-ST-2', '0.1');
    type('input-grade-final-ST-2', '0.2');
    expect(text(id('text-total-ST-2'))).toBe('30.3');
    type('input-grade-final-ST-1', '27');
    expect(text(id('text-total-ST-1'))).toBe('70');
  });

  describe('F9 (A3, #4, #21): the Total ignores invalid boxes; the hint names the reason', () => {
    it.each([
      ['7.55', 'The mark can have one decimal place only.'],
      ['11', '0–10'],
      ['-1', '0–10'],
    ])('Midterm %s: the Total ignores the box, the hint is "%s", Save draft and Submit are blocked', (value, hint) => {
      const { id, text, type } = render();
      const before = text(id('text-total-ST-1'));
      type('input-grade-midterm-ST-1', '');
      const withoutMidterm = text(id('text-total-ST-1'));
      type('input-grade-midterm-ST-1', value);
      expect(text(id('text-total-ST-1'))).toBe(withoutMidterm);
      expect(text(id('text-total-ST-1'))).not.toBe(before);
      const cell = id('input-grade-midterm-ST-1')!.closest('td')!;
      expect(cell.querySelector('.grade-error')?.textContent).toBe(hint);
      expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(true);
      expect(text(id('text-invalid-entries'))).toBe('1 invalid');
    });

    it('valid values are counted (7.5 and 10)', () => {
      const { id, text, type } = render();
      type('input-grade-midterm-ST-1', '');
      const base = Number(text(id('text-total-ST-1')));
      type('input-grade-midterm-ST-1', '7.5');
      expect(Number(text(id('text-total-ST-1')))).toBe(base + 7.5);
      type('input-grade-midterm-ST-1', '10');
      expect(Number(text(id('text-total-ST-1')))).toBe(base + 10);
      expect(id('input-grade-midterm-ST-1')!.closest('td')!.querySelector('.grade-error')).toBeNull();
    });

    it('a row with no marks shows "—", not 0', () => {
      const { id, text, type, element } = render();
      for (const input of [...element.querySelectorAll<HTMLInputElement>('[data-testid$="-ST-2"].grade-input')]) {
        if (!input.disabled) type(input.getAttribute('data-testid')!, '');
      }
      expect(text(id('text-total-ST-2'))).toBe('—');
    });
  });

  it('a box that holds "7." while typing (empty value with badInput) keeps the mark: not missing, not invalid', () => {
    const { fixture, element, id, text, type } = render();
    type('input-grade-final-ST-1', '7');
    const field = id<HTMLInputElement>('input-grade-final-ST-1')!;
    Object.defineProperty(field, 'validity', { value: { badInput: true }, configurable: true });
    field.value = '';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(field.className).not.toContain('is-missing');
    expect(field.className).not.toContain('is-invalid');
    expect(element.querySelector('.grade-error')).toBeNull();
    expect(text(id('text-total-ST-1'))).toBe('50');
    expect(text(id('text-missing-entries'))).toBe('4 entries missing');
  });

  it('missing pill, Show missing only, Show all students', () => {
    const { id, text, click, names } = render();
    expect(text(id('text-missing-entries'))).toBe('4 entries missing');
    expect(id('text-missing-entries')!.className).toContain('status-warn');
    expect(text(id('button-toggle-missing'))).toBe('Show missing only');
    click('button-toggle-missing');
    expect(names()).toEqual(['Farida Amr', 'Habiba Sherif']);
    expect(text(id('button-toggle-missing'))).toBe('Show all students');
    click('button-toggle-missing');
    expect(names()).toHaveLength(3);
  });

  describe('F10.2 D1: Show missing only keeps the row while typing', () => {
    const typeKeys = (field: HTMLInputElement, fixture: ReturnType<typeof render>['fixture'], value: string) => {
      field.focus();
      for (let index = 1; index <= value.length; index++) {
        field.value = value.slice(0, index);
        field.dispatchEvent(new Event('input'));
        fixture.detectChanges();
      }
    };

    it('typing 45 in the last missing box keeps the focus and the full value', () => {
      const { id, click, names, fixture, type } = render();
      click('button-toggle-missing');
      type('input-grade-oral-ST-3', '8');
      const final = id<HTMLInputElement>('input-grade-final-ST-3')!;
      typeKeys(final, fixture, '45');
      expect(final.isConnected).toBe(true);
      expect(document.activeElement).toBe(final);
      expect(id<HTMLInputElement>('input-grade-final-ST-3')).toBe(final);
      expect(final.value).toBe('45');
      expect(names()).toEqual(['Farida Amr', 'Habiba Sherif']);
      expect(id('text-total-ST-3')?.textContent).toBe('82');
    });

    it('a complete row leaves the list when the focus leaves the row, not while moving inside it', () => {
      const { id, click, names, fixture, type } = render();
      click('button-toggle-missing');
      type('input-grade-oral-ST-3', '8');
      const final = id<HTMLInputElement>('input-grade-final-ST-3')!;
      typeKeys(final, fixture, '45');
      const oral = id<HTMLInputElement>('input-grade-oral-ST-3')!;
      final.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: oral }));
      fixture.detectChanges();
      expect(names()).toEqual(['Farida Amr', 'Habiba Sherif']);
      final.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      fixture.detectChanges();
      expect(names()).toEqual(['Farida Amr']);
    });

    it('with the filter off nothing is kept or hidden', () => {
      const { id, names, fixture } = render();
      const final = id<HTMLInputElement>('input-grade-final-ST-2')!;
      typeKeys(final, fixture, '45');
      final.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
      fixture.detectChanges();
      expect(names()).toHaveLength(3);
    });
  });

  describe('F10.2 D2: Returned course signal (optional resultStatus)', () => {
    const optionTexts = (element: HTMLElement) => [...element.querySelectorAll<HTMLOptionElement>('[data-testid="select-grade-course"] option')].map((option) => option.textContent?.trim());

    it('with the field: the Returned course ends with " · Returned" and opens first', () => {
      const courses = coursesSample();
      courses.courses = courses.courses.map((item) => ({ ...item, resultStatus: item.offeringID === 315 ? 'Returned' as const : 'Draft' as const }));
      const { element, id } = render({ courses });
      expect(optionTexts(element)[1]).toBe('CS 315 · Operating Systems (Junior) · Returned');
      expect(optionTexts(element).filter((item) => item?.endsWith(' · Returned'))).toHaveLength(1);
      expect(id<HTMLSelectElement>('select-grade-course')!.value).toBe('315');
      expect(id('notice-grades-returned') ?? element.querySelector('.notice-warn')).not.toBeNull();
    });

    it('without the field: no label and the first course opens, as today', () => {
      const { element, id } = render();
      expect(optionTexts(element)[0]).toBe('IS 301 · Database Systems (Junior)');
      expect(optionTexts(element).some((item) => item?.includes('Returned'))).toBe(false);
      expect(id<HTMLSelectElement>('select-grade-course')!.value).toBe('301');
    });
  });

  it('an out-of-range mark or two decimal places: "0–max" or (F9) the one-decimal sentence, the invalid pill, Save draft disabled', () => {
    const { element, id, text, type } = render();
    type('input-grade-final-ST-1', '55');
    expect(id('input-grade-final-ST-1')!.className).toContain('is-invalid');
    expect(id('input-grade-final-ST-1')!.getAttribute('aria-invalid')).toBe('true');
    expect(text(element.querySelector('.grade-error'))).toBe('0–50');
    expect(text(id('text-invalid-entries'))).toBe('1 invalid');
    expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(true);
    type('input-grade-final-ST-1', '7.25');
    expect(text(id('text-invalid-entries'))).toBe('1 invalid');
    expect(text(element.querySelector('.grade-error'))).toBe('The mark can have one decimal place only.');
    expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(true);
    type('input-grade-final-ST-1', '7.5');
    expect(id('text-invalid-entries')).toBeNull();
    type('input-grade-final-ST-1', '50');
    expect(id('text-invalid-entries')).toBeNull();
    expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(false);
  });

  it('group filter and search', () => {
    const { id, select, type, names } = render();
    expect([...id<HTMLSelectElement>('select-grade-group')!.options].map((option) => option.textContent)).toEqual(['All section groups', 'Section 1', 'Section 2']);
    select('select-grade-group', '1');
    expect(names()).toEqual(['Ahmed Tarek', 'Habiba Sherif']);
    type('input-grade-search', 'st-3');
    expect(names()).toEqual(['Habiba Sherif']);
    type('input-grade-search', 'nobody');
    expect(names()).toEqual([]);
  });

  it('Save draft sends every row and shows the answer with the notice', () => {
    const { id, text, click, type } = render();
    type('input-grade-midterm-ST-2', '6');
    click('button-save-draft');
    expect(saves).toHaveLength(1);
    expect(saves[0].body.marks).toEqual([
      { enrollmentID: 1, attendance: 9, practical: 18, midterm: 8, oral: 8, final: 44 },
      { enrollmentID: 2, attendance: 8, practical: 15, midterm: 6, oral: 7, final: null },
      { enrollmentID: 3, attendance: 7, practical: 14, midterm: 8, oral: null, final: null },
    ]);
    expect(text(id('notice-grade-message'))).toBe(GRADEBOOK_MESSAGES.draftSaved);
    expect(id<HTMLInputElement>('input-grade-midterm-ST-2')!.value).toBe('6');
    type('input-grade-oral-ST-3', '5');
    expect(id('notice-grade-message')).toBeNull();
  });

  it('a failed Save draft shows the API message in a warning notice', () => {
    const { id, text, click } = render({ save: () => throwError(() => ({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' })) });
    click('button-save-draft');
    expect(text(id('notice-grade-error'))).toBe('Entering grades is turned off by the University Admin.');
    expect(id('notice-grade-error')!.className).toContain('notice-warn');
  });

  it('F3.5: a 400 marks[i].<component> shows next to that box (row i of the body); one it cannot place goes to the notice', () => {
    const fieldErrors = { 'marks[1].midterm': 'The mark must be between 0 and 10.', 'marks[2].enrollmentID': 'This student is not enrolled in this course.' };
    const { id, text, click, type } = render({ save: () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Some marks are outside their limits.', fieldErrors })) });
    click('button-save-draft');
    expect(text(id('error-grade-midterm-ST-2'))).toBe('The mark must be between 0 and 10.');
    expect(id('error-grade-midterm-ST-2')!.className).toBe('grade-error');
    expect(id('error-grade-midterm-ST-1')).toBeNull();
    expect(text(id('notice-grade-error'))).toBe('Some marks are outside their limits. This student is not enrolled in this course.');
    type('input-grade-midterm-ST-2', '7');
    expect(id('error-grade-midterm-ST-2')).toBeNull();
  });

  it('F5.6 point 5: Save draft and Submit send all five components of every row (null for an empty box)', () => {
    const { click, type } = render();
    click('button-save-draft');
    for (const row of saves[0].body.marks) expect(Object.keys(row).sort()).toEqual(['attendance', 'enrollmentID', 'final', 'midterm', 'oral', 'practical']);
    for (const [testId, value] of [['input-grade-midterm-ST-2', '6'], ['input-grade-final-ST-2', '20'], ['input-grade-oral-ST-3', '6'], ['input-grade-final-ST-3', '21']]) type(testId, value);
    click('button-submit-grades');
    click('button-confirm-submit');
    expect(saves).toHaveLength(2);
    for (const row of saves[1].body.marks) expect(Object.keys(row)).toHaveLength(6);
    expect(submits).toEqual([301]);
  });

  it('a refused submit (the save passed) shows the Submit grades sentence (Yara, 4 Dec 2026)', () => {
    const { id, text, click, type } = render({ submit: () => throwError(() => ({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' })) });
    for (const [testId, value] of [['input-grade-midterm-ST-2', '6'], ['input-grade-final-ST-2', '20'], ['input-grade-oral-ST-3', '6'], ['input-grade-final-ST-3', '21']]) type(testId, value);
    click('button-submit-grades');
    click('button-confirm-submit');
    expect(text(id('notice-grade-error'))).toBe('Submitting grades is turned off by the University Admin.');
  });

  it('F5.6 point 7: marks[i] is the position in the array sent, not the row on the screen (search narrows the screen to one row)', () => {
    const fieldErrors = { 'marks[2].oral': 'The mark must be between 0 and 10.' };
    const { id, text, click, type, names } = render({ save: () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Some marks are outside their limits.', fieldErrors })) });
    type('input-grade-search', 'Habiba');
    expect(names()).toEqual(['Habiba Sherif']);
    click('button-save-draft');
    expect(saves[0].body.marks.map((row) => row.enrollmentID)).toEqual([1, 2, 3]);
    expect(text(id('error-grade-oral-ST-3'))).toBe('The mark must be between 0 and 10.');
    expect(text(id('notice-grade-error'))).toBe('Some marks are outside their limits.');
  });

  it('F3.5: a 400 from the save before Submit places its field errors the same way', () => {
    const { id, text, click, type } = render({ save: () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Check the marks.', fieldErrors: { 'marks[0].final': 'The mark must be between 0 and 10.' } })) });
    for (const [testId, value] of [['input-grade-midterm-ST-2', '6'], ['input-grade-final-ST-2', '20'], ['input-grade-oral-ST-3', '6'], ['input-grade-final-ST-3', '21']]) type(testId, value);
    click('button-submit-grades');
    click('button-confirm-submit');
    expect(submits).toEqual([]);
    expect(text(id('error-grade-final-ST-1'))).toBe('The mark must be between 0 and 10.');
    expect(text(id('notice-grade-error'))).toBe('Check the marks.');
  });

  it('Submit with missing marks: the blocked dialog with the counts; "Show missing grades" turns the filter on', () => {
    const { id, text, click, select, type, names } = render();
    select('select-grade-group', '1');
    type('input-grade-search', 'Ahmed');
    click('button-submit-grades');
    const dialog = id('dialog-grades-incomplete')!;
    expect(text(dialog.querySelector('.eyebrow'))).toBe('IS 301 · cannot submit yet');
    expect(text(dialog.querySelector('h2'))).toBe('Some grades are missing');
    expect(text(id('text-blocked-detail'))).toBe('4 grade entries are still empty for 2 students. Complete every component for every student, then submit again.');
    click('button-show-missing');
    expect(id('dialog-grades-incomplete')).toBeNull();
    expect(id<HTMLInputElement>('input-grade-search')!.value).toBe('');
    expect(id<HTMLSelectElement>('select-grade-group')!.value).toBe('all');
    expect(names()).toEqual(['Farida Amr', 'Habiba Sherif']);
    expect(submits).toEqual([]);
  });

  it('the blocked dialog says "invalid" and has only Close when every entry is filled but one is out of range', () => {
    const { id, text, click, type } = render();
    for (const [testId, value] of [['input-grade-midterm-ST-2', '6'], ['input-grade-final-ST-2', '20'], ['input-grade-oral-ST-3', '6'], ['input-grade-final-ST-3', '60']]) type(testId, value);
    click('button-submit-grades');
    expect(text(id('dialog-grades-incomplete')!.querySelector('h2'))).toBe('Some grades are invalid');
    expect(text(id('text-blocked-detail'))).toBe('1 entries are outside the allowed range. Complete every component for every student, then submit again.');
    expect(id('button-show-missing')).toBeNull();
    click('button-blocked-close');
    expect(id('dialog-grades-incomplete')).toBeNull();
  });

  it('Submit with every mark: the confirm dialog; Cancel closes; Submit grades saves, submits and locks the book', () => {
    const { element, id, text, click, type } = render();
    for (const [testId, value] of [['input-grade-midterm-ST-2', '6'], ['input-grade-final-ST-2', '20'], ['input-grade-oral-ST-3', '6'], ['input-grade-final-ST-3', '21']]) type(testId, value);
    expect(text(id('text-missing-entries'))).toBe('All entries complete');
    expect(id('text-missing-entries')!.className).toContain('status-active');
    expect(id('button-toggle-missing')).toBeNull();
    click('button-submit-grades');
    const dialog = id('dialog-submit-grades')!;
    expect(text(dialog.querySelector('.eyebrow'))).toBe('IS 301 · 3 students');
    expect(text(dialog.querySelector('h2'))).toBe('Submit grades to College?');
    expect(text(dialog.querySelector('p:not(.eyebrow)'))).toBe('After submitting, grades are locked and sent to the College Admin for approval. You cannot edit them unless the College Admin returns them.');
    click('button-cancel-submit');
    expect(id('dialog-submit-grades')).toBeNull();
    click('button-submit-grades');
    click('button-confirm-submit');
    expect(saves).toHaveLength(1);
    expect(submits).toEqual([301]);
    expect(text(id('notice-grade-message'))).toBe(GRADEBOOK_MESSAGES.submitted);
    expect(text(id('notice-grade-locked'))).toBe('Submitted to the College Admin. Grades are locked while they are reviewed.');
    expect([...element.querySelectorAll<HTMLInputElement>('.grade-input')].every((input) => input.disabled)).toBe(true);
    expect([...element.querySelectorAll('.ins-steps li')].map((step) => step.className)).toEqual(['done', 'current', '', '']);
    expect(id<HTMLButtonElement>('button-submit-grades')!.disabled).toBe(true);
    expect(id<HTMLInputElement>('input-grade-final-ST-3')!.value).toBe('21');
  });

  it('a refused Submit (409 marks_missing) shows the API message and keeps the book in Draft', () => {
    const { id, text, click, type } = render({ submit: () => throwError(() => ({ status: 409, code: 'marks_missing', message: '2 grade entries are still empty.' })) });
    for (const [testId, value] of [['input-grade-midterm-ST-2', '6'], ['input-grade-final-ST-2', '20'], ['input-grade-oral-ST-3', '6'], ['input-grade-final-ST-3', '21']]) type(testId, value);
    click('button-submit-grades');
    click('button-confirm-submit');
    expect(text(id('notice-grade-error'))).toBe('2 grade entries are still empty.');
    expect(id('notice-grade-locked')).toBeNull();
    expect(id<HTMLInputElement>('input-grade-oral-ST-1')!.disabled).toBe(false);
  });

  it('Returned: the warning notice with the reason, the Draft step current, still editable (Save draft and Submit on)', () => {
    const { element, id, select, text } = render();
    select('select-grade-course', '315');
    expect(text(id('notice-grade-returned'))).toBe('Returned by the College Admin: Please check the practical marks of group 2.');
    expect(id('notice-grade-returned')!.querySelector('strong')?.textContent).toBe('Returned by the College Admin:');
    expect(id('notice-grade-returned')!.className).toContain('notice-warn');
    expect(id<HTMLButtonElement>('button-submit-grades')!.disabled).toBe(false);
    expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(false);
    expect([...element.querySelectorAll('.ins-steps li')].map((step) => [text(step), step.className])).toEqual([
      ['1Draft', 'current'], ['2Submitted', ''], ['3Approved', ''], ['4Published', ''],
    ]);
    expect([...element.querySelectorAll<HTMLInputElement>('.grade-input')].some((input) => input.disabled)).toBe(false);
    expect(id('notice-grade-locked')).toBeNull();
  });

  it('Submitted, Approved and Published are locked with their notices; the inputs and both actions are disabled', () => {
    const { element, id, select, text } = render();
    const cases: [string, string, string[]][] = [
      ['320', 'Submitted to the College Admin. Grades are locked while they are reviewed.', ['done', 'current', '', '']],
      ['410', 'Approved by the College Admin. Results will be visible to students after publishing.', ['done', 'done', 'current', '']],
      ['500', 'Published. Each student sees these results once all of his or her courses in this term are published.', ['done', 'done', 'done', 'current']],
    ];
    for (const [value, notice, steps] of cases) {
      select('select-grade-course', value);
      expect(text(id('notice-grade-locked'))).toBe(notice);
      expect(id('notice-grade-locked')!.className).toContain('notice-info');
      expect([...element.querySelectorAll('.ins-steps li')].map((step) => step.className)).toEqual(steps);
      expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(true);
      expect(id<HTMLButtonElement>('button-submit-grades')!.disabled).toBe(true);
      expect(id('button-save-draft')!.className).toContain('ins-heading-action');
      expect(id('notice-grade-returned')).toBeNull();
      expect([...element.querySelectorAll<HTMLInputElement>('.grade-input')].every((input) => input.disabled)).toBe(true);
    }
    expect(id('select-grade-group')).toBeNull();
    expect(text(element.querySelector('.ins-grade-table tbody .person-cell small'))).toBe('ST-1');
    expect(element.querySelector('[data-testid="button-reset-demo-grades"]')).toBeNull();
  });

  it('a new course clears the message and the filters', () => {
    const { id, click, select, names } = render();
    click('button-toggle-missing');
    click('button-save-draft');
    select('select-grade-course', '315');
    expect(id('notice-grade-message')).toBeNull();
    expect(names()).toHaveLength(3);
  });

  it('empty and error states', () => {
    const none = render({ courses: { term: TERM, courses: [] } });
    expect(none.text(none.element.querySelector('.empty-state'))).toContain(NO_GRADE_COURSES_TEXT);
    TestBed.resetTestingModule();
    const failed = render({ courses: { status: 500, code: 'server_error', message: 'x' } });
    expect(failed.text(failed.id('text-gradebook-error'))).toBe(GRADEBOOK_LOAD_ERROR);
    expect(failed.id('button-gradebook-retry')).not.toBeNull();
    TestBed.resetTestingModule();
    const denied = render({ courses: { status: 403, code: 'permission_disabled', message: 'Turned off.' } });
    expect(denied.text(denied.id('text-gradebook-error'))).toBe('Turned off.');
  });
  describe('F7: limits, deprivation and the API results', () => {
    const withLimits = (limits: GradeLimits, students?: (list: GradebookStudent[]) => GradebookStudent[]) => (offeringID: number): Gradebook => {
      const book = bookFor(offeringID);
      const clear = (list: GradebookStudent[]) => list.map((student) => ({ ...student, marks: Object.fromEntries(Object.entries(student.marks).map(([key, value]) => [key, limits[key as keyof GradeLimits] === 0 ? null : value])) as GradeMarks }));
      return { ...book, limits, students: (students ?? ((list) => list))(clear(book.students)) };
    };
    const headers = (element: HTMLElement) => [...element.querySelectorAll('.ins-grade-table thead th')].map((cell) => cell.textContent?.replace(/s+/g, ' ').trim());

    it('a course without a practical part: no Practical column or box, Oral / 20 and Final / 60 from the API, practical sent as null', () => {
      const { element, id, click } = render({ book: withLimits(NO_PRACTICAL) });
      expect(headers(element)).toEqual(['Student', 'Attendance/ 10', 'Midterm/ 10', 'Oral/ 20', 'Final/ 60', 'Total/ 100', 'Grade']);
      expect(id('input-grade-practical-ST-1')).toBeNull();
      expect(id<HTMLInputElement>('input-grade-oral-ST-1')!.max).toBe('20');
      expect(id<HTMLInputElement>('input-grade-final-ST-1')!.max).toBe('60');
      expect(element.querySelectorAll('.ins-grade-table colgroup col')).toHaveLength(7);
      click('button-save-draft');
      expect(saves[0].body.marks.every((row) => row.practical === null)).toBe(true);
    });

    it('a Graduation Project: only Practical / 50 and Oral / 50; the missing count covers the used components only', () => {
      const { element, id, text } = render({ book: withLimits(GRADUATION_PROJECT) });
      expect(headers(element)).toEqual(['Student', 'Practical/ 50', 'Oral/ 50', 'Total/ 100', 'Grade']);
      for (const key of ['attendance', 'midterm', 'final']) expect(id(`input-grade-${key}-ST-1`)).toBeNull();
      expect(text(id('text-missing-entries'))).toBe('1 entries missing');
    });

    it('nothing on the page holds the old 10/20/30/10/30 limits: the headings follow any limits the API sends', () => {
      const odd: GradeLimits = { attendance: 5, practical: 25, midterm: 15, oral: 5, final: 50 };
      const { element, id, type, text } = render({ book: withLimits(odd) });
      expect(headers(element)).toEqual(['Student', 'Attendance/ 5', 'Practical/ 25', 'Midterm/ 15', 'Oral/ 5', 'Final/ 50', 'Total/ 100', 'Grade']);
      type('input-grade-attendance-ST-1', '6');
      expect(text(element.querySelector('.grade-error'))).toBe('0–5');
      expect(id<HTMLInputElement>('input-grade-practical-ST-1')!.max).toBe('25');
    });

    it('a deprived student: the shared tag, the Final locked at 0 (never missing), and 0 sent for the Final', () => {
      const deprive = (list: GradebookStudent[]) => list.map((student) => (student.loginID === 'ST-2' ? { ...student, deprived: true, letter: 'F', passed: false, marks: { ...student.marks, final: 0 } } : student));
      const { element, id, text, click } = render({ book: withLimits(WITH_PRACTICAL, deprive) });
      const row = id('input-grade-final-ST-2')!.closest('tr')!;
      expect(text(row.querySelector('[data-testid="tag-deprived"]'))).toBe(DEPRIVED_TEXT);
      expect(row.querySelector('[data-testid="tag-deprived"]')!.className).toContain('status-danger');
      expect(element.querySelectorAll('[data-testid="tag-deprived"]')).toHaveLength(1);
      const final = id<HTMLInputElement>('input-grade-final-ST-2')!;
      expect([final.disabled, final.value, final.className.includes('is-missing')]).toEqual([true, '0', false]);
      expect(id<HTMLInputElement>('input-grade-midterm-ST-2')!.disabled).toBe(false);
      expect(text(id('text-missing-entries'))).toBe('3 entries missing');
      expect(text(id('text-letter-ST-2'))).toBe('F');
      click('button-save-draft');
      expect(saves[0].body.marks[1].final).toBe(0);
    });

    it('letter and passed are shown as the API sends them: failed tone for passed false, a dash for a null letter', () => {
      const result = (list: GradebookStudent[]) => list.map((student) => (student.loginID === 'ST-1' ? { ...student, letter: 'C−', passed: false } : student));
      const { id } = render({ book: withLimits(WITH_PRACTICAL, result) });
      const letter = id('text-letter-ST-1')!.querySelector('.grade-letter')!;
      expect([letter.textContent, letter.className.includes('grade-letter-failed'), letter.getAttribute('title')]).toEqual(['C−', true, 'Failed']);
      expect(id('text-letter-ST-2')!.textContent?.trim()).toBe('—');
    });

    it('400 validation_error: the API texts as sent, placed by marks[i].{component}; an unused component goes to the notice', () => {
      const fieldErrors = {
        'marks[1].final': 'The student is deprived of the final exam.',
        'marks[0].midterm': 'The mark must be between 0 and 10.',
        'marks[2].practical': 'This course has no practical mark.',
      };
      const { id, text, click } = render({ book: withLimits(NO_PRACTICAL), save: () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Check the marks.', fieldErrors })) });
      click('button-save-draft');
      expect(text(id('error-grade-final-ST-2'))).toBe('The student is deprived of the final exam.');
      expect(text(id('error-grade-midterm-ST-1'))).toBe('The mark must be between 0 and 10.');
      expect(text(id('notice-grade-error'))).toBe('Check the marks. This course has no practical mark.');
    });
  });

  describe('F7c: marks sent and the API sentence', () => {
    it('sends a number or null for every mark: an empty box and a box with text are null, 7.5 is 7.5', () => {
      const { click, type, id } = render();
      type('input-grade-midterm-ST-1', '');
      type('input-grade-midterm-ST-2', '7.5');
      type('input-grade-oral-ST-3', 'abc');
      expect(id<HTMLInputElement>('input-grade-oral-ST-3')!.value).toBe('');
      click('button-save-draft');
      const sent = saves[0].body.marks;
      for (const row of sent) for (const key of ['attendance', 'practical', 'midterm', 'oral', 'final'] as const) expect(row[key] === null || typeof row[key] === 'number').toBe(true);
      expect([sent[0].midterm, sent[1].midterm, sent[2].oral]).toEqual([null, 7.5, null]);
    });

    it('7.55 is red with the page hint and Save draft is blocked; the API sentence under a box wins over the page hint', () => {
      const { fixture, click, type, id, element } = render();
      type('input-grade-midterm-ST-2', '7.55');
      const cell = () => id('input-grade-midterm-ST-2')!.closest('td')!;
      expect(id('input-grade-midterm-ST-2')!.classList.contains('is-invalid')).toBe(true);
      expect(cell().querySelector('.grade-error')?.textContent).toBe('The mark can have one decimal place only.');
      expect(id<HTMLButtonElement>('button-save-draft')!.disabled).toBe(true);
      click('button-save-draft');
      expect(saves).toEqual([]);
      (fixture.componentInstance as unknown as { fieldErrors: { set(value: ReadonlyMap<string, string>): void } }).fieldErrors.set(new Map([['2:midterm', 'The mark can have one decimal place only.']]));
      fixture.detectChanges();
      expect([...cell().querySelectorAll('.grade-error')].map((node) => node.textContent)).toEqual(['The mark can have one decimal place only.']);
      expect(id('input-grade-midterm-ST-2')!.classList.contains('is-invalid')).toBe(true);
      expect(cell().querySelectorAll('.grade-error').length).toBe(1);
    });

    it('a 400 places the API sentences, as sent, under the right boxes', () => {
      const fieldErrors = { 'marks[0].oral': 'The mark can have one decimal place only.', 'marks[2].practical': 'The mark must be between 0 and 20.', 'marks[1].attendance': 'The value is not valid.' };
      const { id, text, click } = render({ save: () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Please correct the highlighted fields.', fieldErrors })) });
      click('button-save-draft');
      expect([text(id('error-grade-oral-ST-1')), text(id('error-grade-practical-ST-3')), text(id('error-grade-attendance-ST-2'))]).toEqual(['The mark can have one decimal place only.', 'The mark must be between 0 and 20.', 'The value is not valid.']);
      expect(id('error-grade-oral-ST-2')).toBeNull();
      expect(text(id('notice-grade-error'))).toBe('Please correct the highlighted fields.');
    });
  });
});
