import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TermService } from '../../../core/term/term.service';
import { AttendanceCourse, AttendanceView } from '../../../models';
import { attendanceCourse, scheduleSample } from '../schedule-attendance.testing';
import { DEPRIVED_TEXT } from '../../../shared/deprived-tag/deprived-tag';
import { ATTENDANCE_LOAD_ERROR, StudentAttendancePage } from './student-attendance.page';
import { StudentAttendanceService } from './student-attendance.service';

function view(courses: AttendanceCourse[]): AttendanceView {
  return { student: scheduleSample().student, advisor: { name: 'Dr. Amr Nassar' }, courses };
}

const good = attendanceCourse({ offeringID: 315, courseCode: 'CS 315', courseName: 'Operating Systems', activityType: 'Lab', percent: 90, status: 'Good', present: 16, late: 2, absent: 2, attended: 18, total: 20 });
const risk = attendanceCourse({ offeringID: 320, courseCode: 'IS 320', courseName: 'Systems Analysis & Design', percent: 70, status: 'AtRisk', present: 12, late: 2, absent: 6, attended: 14, total: 20 });
const warning = attendanceCourse();

describe('StudentAttendancePage', () => {
  let calls: number;

  function render(data: AttendanceView | { status: number; code: string; message: string } = view([warning, good, risk])) {
    calls = 0;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: StudentAttendanceService,
          useValue: {
            get: () => {
              calls++;
              return 'courses' in data ? of(data) : throwError(() => data);
            },
          },
        },
        { provide: TermService, useValue: { current: () => of({ termID: 1, academicYear: '2026/2027', termName: 'First' }) } },
      ],
    });
    const fixture = TestBed.createComponent(StudentAttendancePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const id = <T extends Element = HTMLElement>(testId: string) => q<T>(`[data-testid="${testId}"]`);
    const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    const click = (testId: string) => {
      id(testId)!.click();
      fixture.detectChanges();
    };
    const rows = () => [...element.querySelectorAll('.student-attendance-table tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent));
    return { fixture, element, q, id, text, click, rows };
  }

  describe('course list', () => {
    it('shows the heading with the term eyebrow, the print button and the info strip', () => {
      const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
      const { q, id, element } = render();
      expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
      expect(q('.page-header h1')?.textContent).toBe('Attendance');
      expect(q('.page-description')?.textContent).toBe('Attendance percentages include all recorded course activities.');
      const info = [...element.querySelectorAll('.attendance-student-info .detail-item')].map((item) => item.textContent);
      expect(info).toEqual(['Student NameMariam Khaled Hassan', 'Student IDST-2021-0842', 'DepartmentInformation Systems', 'LevelJunior', 'Academic AdvisorDr. Amr Nassar']);
      id('button-print-attendance')!.click();
      expect(print).toHaveBeenCalledTimes(1);
      print.mockRestore();
    });

    it('D43: the eyebrow has no sample text', () => {
      expect(render(view([good])).q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term');
    });

    it('F9 (#12): a 1-credit course says "1 credit hour"', () => {
      const { text } = render(view([{ ...good, creditHours: 1 }]));
      expect(text('[data-testid="button-course-attendance-CS-315"] .attendance-course-copy')).toContain('CS 315 · 1 credit hour18');
    });

    it('shows one card per course with the ring, the lines and the pill', () => {
      const { id, text } = render();
      const card = id('button-course-attendance-CS-315')!;
      expect(card.tagName).toBe('BUTTON');
      expect(card.className).toBe('panel attendance-course-card');
      expect(text('[data-testid="button-course-attendance-CS-315"] .attendance-ring')).toBe('90%attendance');
      expect(text('[data-testid="button-course-attendance-CS-315"] .attendance-course-copy')).toBe('Operating SystemsCS 315 · 3 credit hours18 / 20 sessions attendedGood');
      expect(card.querySelector('.attendance-course-copy .student-code')?.textContent).toBe('CS 315');
      expect(card.querySelector('svg')).not.toBeNull();
    });

    it('D45: Good, Warning and At risk looks', () => {
      const { id } = render();
      const look = (code: string) => {
        const card = id(`button-course-attendance-${code}`)!;
        const pill = card.querySelector('.status-pill')!;
        return [pill.textContent, pill.className, (card.querySelector('.attendance-ring') as HTMLElement).style.background];
      };
      expect(look('CS-315')[0]).toBe('Good');
      expect(look('CS-315')[1]).toContain('status-active');
      expect(look('CS-315')[2]).toContain('90%');
      expect(look('IS-301')[0]).toBe('Warning');
      expect(look('IS-301')[1]).toContain('status-warn');
      expect(look('IS-320')[0]).toBe('At risk');
      expect(look('IS-320')[1]).toContain('status-danger');
    });

    it('shows the empty state when there is no course', () => {
      const { element, q } = render(view([]));
      expect(q('.attendance-course-grid')).toBeNull();
      expect(element.querySelector('.empty-state h3')?.textContent).toBe('No registered courses');
      expect(element.querySelector('.empty-state p')?.textContent).toBe('Attendance appears after you register courses.');
    });
  });

  describe('details', () => {
    it('opens a course without a new request, and Back to courses returns to the list', () => {
      const { click, q, id } = render();
      click('button-course-attendance-IS-320');
      expect(calls).toBe(1);
      expect(q('.page-header .eyebrow')?.textContent).toBe('2026/2027 · First Term · IS 320');
      expect(q('.page-header h1')?.textContent).toBe('Attendance Details');
      expect(q('.page-description')?.textContent).toBe('Late arrivals count as attended. The percentage combines lecture and course activity sessions.');
      expect(q('.attendance-student-info')).not.toBeNull();
      click('button-back-attendance-courses');
      expect(q('.page-header h1')?.textContent).toBe('Attendance');
      expect(id('button-course-attendance-IS-320')).not.toBeNull();
      expect(calls).toBe(1);
    });

    it('shows the ring card and the four summary cards (Section course)', () => {
      const { click, text, id } = render();
      click('button-course-attendance-IS-301');
      expect(text('[data-testid="ring-attendance-overall"]')).toBe('75%attendance');
      expect(text('.attendance-ring-copy')).toBe('Overall attendanceWarning');
      expect(text('[data-testid="card-attendance-attended"]')).toBe('Attended2On time');
      expect(id('card-attendance-attended')!.classList).toContain('stat-present');
      expect(text('[data-testid="card-attendance-late"]')).toBe('Late1Counted as attended');
      expect(text('[data-testid="card-attendance-absent"]')).toBe('Absent1Missed sessions');
      expect(text('[data-testid="card-attendance-total-sessions"]')).toBe('Total Sessions4Lectures + sections');
      expect(text('.table-panel .section-heading .eyebrow')).toBe('IS 301 · Database Systems');
      expect(text('[data-testid="pill-attendance-combined"]')).toBe('Warning · 75% combined');
    });

    it('the total hint reads "Lectures + labs" for a Lab course and "Lectures" for None', () => {
      const none = attendanceCourse({ offeringID: 201, courseCode: 'STA 201', courseName: 'Applied Statistics', activityType: 'None', sessions: attendanceCourse().sessions.filter((item) => item.sessionType === 'Lecture') });
      const { click, text, id } = render(view([good, none]));
      click('button-course-attendance-CS-315');
      expect(text('[data-testid="card-attendance-total-sessions"] small')).toBe('Lectures + labs');
      click('button-back-attendance-courses');
      click('button-course-attendance-STA-201');
      expect(text('[data-testid="card-attendance-total-sessions"] small')).toBe('Lectures');
      expect(id('tab-attendance-lecture')).not.toBeNull();
      expect(id('tab-attendance-activity')).toBeNull();
    });

    it('filters the sessions by tab, in the order the API sends them', () => {
      const { click, rows, text, id } = render();
      click('button-course-attendance-IS-301');
      expect(id('tab-attendance-lecture')!.classList).toContain('active');
      expect(text('.student-attendance-table-heading')).toBe('Lecture sessions');
      expect(rows()).toEqual([
        ['01', '27 Sep 2026', '09:00–12:00', 'Present'],
        ['02', '04 Oct 2026', '09:00–12:00', 'Late'],
        ['03', '11 Oct 2026', '09:00–12:00', 'Present'],
      ]);
      click('tab-attendance-activity');
      expect(text('[data-testid="tab-attendance-activity"]')).toBe('Section');
      expect(text('.student-attendance-table-heading')).toBe('Section sessions');
      expect(rows()).toEqual([['01', '08 Oct 2026', '13:00–15:00', 'Absent']]);
      const pill = (status: string) => [...document.querySelectorAll('.student-attendance-table .status-pill')].find((item) => item.textContent === status)?.className;
      expect(pill('Absent')).toContain('status-danger');
      click('tab-attendance-lecture');
      expect(pill('Present')).toContain('status-active');
      expect(pill('Late')).toContain('status-warn');
    });

    it('opening another course starts on the Lecture tab', () => {
      const { click, text } = render();
      click('button-course-attendance-IS-301');
      click('tab-attendance-activity');
      click('button-back-attendance-courses');
      click('button-course-attendance-CS-315');
      expect(text('.student-attendance-table-heading')).toBe('Lecture sessions');
    });

    it('D46, D47: a course with no recorded session shows 0%, no status pill, "0% combined" and "No sessions recorded yet."', () => {
      const empty = attendanceCourse({ offeringID: 110, courseCode: 'IS 110', courseName: 'Introduction to Information Systems', percent: 0, status: null, present: 0, late: 0, absent: 0, attended: 0, total: 0, sessions: [] });
      const { click, text, q, element, id } = render(view([empty]));
      expect(text('[data-testid="button-course-attendance-IS-110"] .attendance-ring')).toBe('0%attendance');
      expect(text('[data-testid="button-course-attendance-IS-110"] .attendance-course-copy small:last-of-type')).toBe('0 / 0 sessions attended');
      expect(id('button-course-attendance-IS-110')!.querySelector('.status-pill')).toBeNull();
      expect((id('button-course-attendance-IS-110')!.querySelector('.attendance-ring') as HTMLElement).style.background).not.toContain('150');
      click('button-course-attendance-IS-110');
      expect(q('.attendance-ring-copy .status-pill')).toBeNull();
      expect(text('.attendance-ring-copy')).toBe('Overall attendance');
      expect(text('[data-testid="pill-attendance-combined"]')).toBe('0% combined');
      expect(id('pill-attendance-combined')!.classList).toContain('status-neutral');
      expect(element.querySelector('.table-panel .empty-state h3')?.textContent).toBe('No sessions recorded yet.');
      expect(q('.grade-tabs')).toBeNull();
      expect(q('.student-attendance-table')).toBeNull();
    });
  });

  it('shows the load error; a 403 permission_disabled shows the page sentence, another 403 the API message', () => {
    expect(render({ status: 500, code: 'unexpected_response', message: 'x' }).id('text-attendance-error')?.textContent).toBe(ATTENDANCE_LOAD_ERROR);
    TestBed.resetTestingModule();
    expect(render({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' }).id('text-attendance-error')?.textContent).toBe('Viewing attendance is turned off by the University Admin.');
    TestBed.resetTestingModule();
    expect(render({ status: 403, code: 'account_inactive', message: 'This account is inactive.' }).id('text-attendance-error')?.textContent).toBe('This account is inactive.');
  });

  it('F7: the deprived tag from the API flag on the course card and the course details; the status label is the API one', () => {
    const deprived = { ...risk, deprived: true };
    const { element, click, q } = render(view([warning, good, deprived]));
    const tags = (root: Element | null) => [...(root?.querySelectorAll('[data-testid="tag-deprived"]') ?? [])].map((tag) => tag.textContent?.trim());
    expect(tags(element.querySelector('[data-testid="button-course-attendance-IS-320"]') ?? element.querySelector('[data-testid^="button-course-attendance-IS"]'))).toEqual([DEPRIVED_TEXT]);
    expect(tags(element).length).toBe(1);
    expect(element.querySelector('[data-testid="tag-deprived"]')?.classList.contains('status-danger')).toBe(true);
    click(element.querySelector('[data-testid="tag-deprived"]')!.closest('button')!.getAttribute('data-testid')!);
    expect(tags(q('.attendance-ring-copy'))).toEqual([DEPRIVED_TEXT]);
    TestBed.resetTestingModule();
    const low = render(view([{ ...risk, percent: 40, deprived: false }]));
    expect(low.element.querySelector('[data-testid="tag-deprived"]')).toBeNull();
  });
});
