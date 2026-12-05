import {
  buildEvents,
  closedNotice,
  coursesOfLevel,
  findConflict,
  formatMeeting,
  groupOptionLabel,
  initialChoices,
  isPreviousLevel,
  localConflictDetails,
  noticeDate,
  previousLevelNote,
  registeredCourses,
  serverConflictDetails,
} from './registration-rules';
import { course, sampleCourses, sampleView } from './registration.testing';

describe('registration rules', () => {
  describe('meeting texts', () => {
    it('formats the lecture cell as "{Day} · {HH:mm}–{HH:mm}"', () => {
      expect(formatMeeting('Sun', '09:00:00', '12:00:00')).toBe('Sun · 09:00–12:00');
    });

    it('labels a group option with the course activity type', () => {
      const [is301, cs315] = sampleCourses();
      expect(groupOptionLabel(is301, 3012)).toBe('Section 2 · Thu 13:00–15:00');
      expect(groupOptionLabel(cs315, 3151)).toBe('Lab 1 · Tue 13:00–15:00');
    });
  });

  describe('buildEvents', () => {
    it('gives the lecture and the selected group, with full day names and HH:mm times', () => {
      const [is301] = sampleCourses();
      expect(buildEvents([is301], { 301: 3012 })).toEqual([
        { courseCode: 'IS 301', courseName: 'Database Systems', type: 'Lecture', day: 'Sunday', start: '09:00', end: '12:00', instructor: 'Dr. Amr Nassar', room: 'CS-204' },
        { courseCode: 'IS 301', courseName: 'Database Systems', type: 'Section', group: 2, day: 'Thursday', start: '13:00', end: '15:00', instructor: 'Eng. Nour Ashraf', room: 'CS-220' },
      ]);
    });

    it('gives only the lecture for a course without groups or without a chosen group', () => {
      const courses = sampleCourses();
      const sta201 = courses.find((item) => item.courseCode === 'STA 201')!;
      expect(buildEvents([sta201], {}).map((event) => event.type)).toEqual(['Lecture']);
      expect(buildEvents([courses[0]], { 301: null }).map((event) => event.type)).toEqual(['Lecture']);
    });
  });

  describe('findConflict (prototype getConflict)', () => {
    const [is301, , , ai220] = sampleCourses();

    it('finds two meetings on the same day that overlap, with the overlapping time', () => {
      const conflict = findConflict(buildEvents([is301, ai220], { 301: 3012, 220: 2201 }))!;
      expect(conflict.first.courseCode).toBe('IS 301');
      expect(conflict.second.courseCode).toBe('AI 220');
      expect([conflict.first.day, conflict.start, conflict.end]).toEqual(['Thursday', '13:00', '15:00']);
      expect(localConflictDetails(conflict)).toEqual({
        firstName: 'Database Systems', firstCode: 'IS 301', secondName: 'Applied Machine Learning', secondCode: 'AI 220', day: 'Thursday', from: '13:00', to: '15:00',
      });
    });

    it('treats meetings that only touch (one ends when the other starts) as no conflict', () => {
      const a = course(1, 'A 1', 'A', 'Junior', 'None', ['Tue', '09:00', '12:00'], []);
      const b = course(2, 'B 1', 'B', 'Junior', 'None', ['Tue', '12:00', '15:00'], []);
      expect(findConflict(buildEvents([a, b], {}))).toBeNull();
    });

    it('finds a partial overlap and ignores other days', () => {
      const a = course(1, 'A 1', 'A', 'Junior', 'None', ['Tue', '09:00', '12:00'], []);
      const b = course(2, 'B 1', 'B', 'Junior', 'None', ['Tue', '11:00', '14:00'], []);
      const c = course(3, 'C 1', 'C', 'Junior', 'None', ['Wed', '11:00', '14:00'], []);
      expect(findConflict(buildEvents([a, b], {}))).toMatchObject({ start: '11:00', end: '12:00' });
      expect(findConflict(buildEvents([a, c], {}))).toBeNull();
    });
  });

  it('names the courses of a server time_conflict from the available list', () => {
    const details = serverConflictDetails({ type: 'time', first: 'AI 220', second: 'IS 301', day: 'Thu', from: '13:00:00', to: '15:00:00' }, sampleCourses());
    expect(details).toEqual({ firstName: 'Applied Machine Learning', firstCode: 'AI 220', secondName: 'Database Systems', secondCode: 'IS 301', day: 'Thursday', from: '13:00', to: '15:00' });
  });

  describe('initialChoices', () => {
    it('keeps the registered group, then the earlier choice, then the first group with seats', () => {
      const view = sampleView();
      const choice = initialChoices(view, { 220: 2202, 330: 9999 });
      expect(choice[301]).toBe(3012);
      expect(choice[315]).toBe(3151);
      expect(choice[220]).toBe(2202);
      expect(choice[330]).toBe(3301);
      expect(choice[201]).toBeNull();
    });

    it('does not keep an earlier choice whose group has no seats left', () => {
      expect(initialChoices(sampleView(), { 220: 2201 })[220]).toBe(2201);
      const view = sampleView();
      view.available.find((item) => item.offeringID === 220)!.groups[1].seatsLeft = 0;
      expect(initialChoices(view, { 220: 2202 })[220]).toBe(2201);
    });

    it('lists the registered courses with their meetings', () => {
      expect(registeredCourses(sampleView()).map((item) => item.courseCode)).toEqual(['IS 301', 'CS 315', 'IS 320']);
    });
  });

  describe('level tabs', () => {
    it('gives the courses of one tab', () => {
      expect(coursesOfLevel(sampleCourses(), 'Sophomore').map((item) => item.courseCode)).toEqual(['MTH 220', 'STA 201']);
      expect(coursesOfLevel(sampleCourses(), 'Freshman')).toEqual([]);
    });

    it('knows the tabs below the student level', () => {
      expect(isPreviousLevel('Sophomore', 'Junior')).toBe(true);
      expect(isPreviousLevel('Junior', 'Junior')).toBe(false);
      expect(isPreviousLevel('Senior', 'Junior')).toBe(false);
    });

    it('previous-level note: one failed course', () => {
      const failed = course(1, 'MTH 220', 'Linear Algebra', 'Sophomore', 'None', ['Mon', '15:00', '18:00'], [], 1);
      expect(previousLevelNote([failed])).toBe('One outstanding failed course is shown for this previous level.');
    });

    it('previous-level note: one course that was not failed', () => {
      const open = course(1, 'STA 201', 'Applied Statistics', 'Sophomore', 'None', ['Tue', '12:00', '15:00'], []);
      expect(previousLevelNote([open])).toBe('One outstanding course is shown for this previous level.');
    });

    it('previous-level note: several courses, all failed', () => {
      const a = course(1, 'A 1', 'A', 'Sophomore', 'None', ['Mon', '09:00', '12:00'], [], 1);
      const b = course(2, 'B 1', 'B', 'Sophomore', 'None', ['Tue', '09:00', '12:00'], [], 2);
      expect(previousLevelNote([a, b])).toBe('2 outstanding failed courses are shown for this previous level.');
    });

    it('previous-level note: several courses, not all failed', () => {
      expect(previousLevelNote(coursesOfLevel(sampleCourses(), 'Sophomore'))).toBe('2 outstanding courses are shown for this previous level.');
    });
  });

  describe('closedNotice', () => {
    const tail = 'You can view courses, but adding, removing and saving are disabled.';

    it('is null while registration is open and allowed', () => {
      expect(closedNotice('Open', true, '2026-10-04')).toBeNull();
    });

    it('explains a turned-off permission first', () => {
      expect(closedNotice('Open', false, '2026-10-04')).toBe(`Course registration is turned off by the University Admin. ${tail}`);
      expect(closedNotice('Closed', false, '2026-10-04')).toBe(`Course registration is turned off by the University Admin. ${tail}`);
    });

    it('gives the opening date while scheduled', () => {
      expect(closedNotice('Scheduled', true, '2026-10-04')).toBe(`Registration is scheduled · Opens on 4 Oct 2026. ${tail}`);
    });

    it('says closed after the window', () => {
      expect(closedNotice('Closed', true, '2026-10-04')).toBe(`Registration is closed. ${tail}`);
    });

    it('reads the date part of a date or a date and time', () => {
      expect(noticeDate('2026-10-04T00:00:00Z')).toBe('4 Oct 2026');
    });

    it('F2.6 (B2): a null date is the shared dash, and Closed with null dates says closed', () => {
      expect(noticeDate(null)).toBe('—');
      expect(closedNotice('Closed', true, null)).toBe(`Registration is closed. ${tail}`);
      expect(closedNotice('Scheduled', true, null)).toBe(`Registration is scheduled · Opens on —. ${tail}`);
    });
  });
});
