import { DashboardClass, DashboardNextClass } from '../../models';
import {
  activityTime,
  attendanceNote,
  barWidth,
  collegeImages,
  creditsRemaining,
  dateLine,
  dayName,
  degreePercent,
  departmentLabel,
  display,
  firstName,
  gpaNote,
  greeting,
  heroClass,
  longDate,
  shortDate,
} from './student-format';

const at = (hours: number, minutes: number) => new Date(2026, 9, 12, hours, minutes);

const lecture: DashboardClass = { startTime: '09:00:00', endTime: '12:00:00', courseCode: 'CS 315', courseName: 'Operating Systems', activityType: 'Lecture', instructorName: 'Dr. Amr Nassar', roomCode: 'CS-118', isNow: true };
const lab: DashboardNextClass = { day: 'Tue', isTomorrow: true, startTime: '13:00:00', endTime: '15:00:00', courseCode: 'CS 315', courseName: 'Operating Systems', activityType: 'Lab', instructorName: 'Eng. Mai Samir', roomCode: 'CS-L2' };

describe('student-format', () => {
  it.each([
    [0, 0, 'Good morning'],
    [11, 59, 'Good morning'],
    [12, 0, 'Good afternoon'],
    [17, 59, 'Good afternoon'],
    [18, 0, 'Good evening'],
    [23, 59, 'Good evening'],
  ])('greeting at %i:%i is "%s"', (hours, minutes, expected) => {
    expect(greeting(at(hours, minutes))).toBe(expected);
  });

  it('builds the date line with the term label', () => {
    expect(dateLine(at(9, 0), '2026/2027', 'First')).toBe('Monday, 12 October 2026 · 2026/2027 · First Term');
  });

  it('uses the first word of the name', () => {
    expect(firstName('Mariam Khaled Hassan')).toBe('Mariam');
    expect(firstName('  Hassan  Tarek ')).toBe('Hassan');
  });

  it.each([
    [0.18, 'Up 0.18 from last term'],
    [-0.18, 'Down 0.18 from last term'],
    [0, 'No change from last term'],
    [null, 'First term on record'],
  ])('GPA note for %s', (change, expected) => {
    expect(gpaNote(change)).toBe(expected);
  });

  it('attendance note uses the singular for one course', () => {
    expect(attendanceNote(6)).toBe('Across 6 registered courses');
    expect(attendanceNote(1)).toBe('Across 1 registered course');
  });

  it('credits remaining never goes below 0', () => {
    expect(creditsRemaining(72, 132)).toBe(60);
    expect(creditsRemaining(140, 132)).toBe(0);
  });

  it('degree percentage is rounded and capped', () => {
    expect(degreePercent(72, 132)).toBe(55);
    expect(degreePercent(0, 132)).toBe(0);
    expect(degreePercent(140, 132)).toBe(100);
    expect(degreePercent(10, 0)).toBe(0);
  });

  it('bar width stays between 0 and 100', () => {
    expect(barWidth(3.47, 4)).toBeCloseTo(86.75);
    expect(barWidth(150, 132)).toBe(100);
  });

  it('formats dates with English month names', () => {
    expect(shortDate('2026-11-12')).toBe('12 Nov');
    expect(longDate('2004-05-18')).toBe('18 May 2004');
  });

  it('activity time is HH:mm today and d MMM yyyy on another day', () => {
    const now = at(15, 0);
    expect(activityTime(new Date(2026, 9, 12, 9, 14).toISOString(), now)).toBe('09:14');
    expect(activityTime(new Date(2026, 8, 15, 10, 0).toISOString(), now)).toBe('15 Sep 2026');
  });

  describe('heroClass', () => {
    it('says "Now in class" with the live dot for the class in progress', () => {
      expect(heroClass([lecture], lab)).toEqual({ label: 'Now in class', live: true, courseName: 'Operating Systems', courseCode: 'CS 315', detail: 'Lecture · 09:00–12:00 · Room CS-118' });
    });
    it('says "Next class" for the first class later today', () => {
      expect(heroClass([{ ...lecture, isNow: false }], lab)).toMatchObject({ label: 'Next class', live: false, detail: 'Lecture · 09:00–12:00 · Room CS-118' });
    });
    it('falls back to the next class on a later day', () => {
      expect(heroClass([], lab)).toMatchObject({ label: 'Next class', live: false, detail: 'Lab · 13:00–15:00 · Room CS-L2' });
    });
    it('is null when there is no class at all', () => {
      expect(heroClass([], null)).toBeNull();
    });
  });

  it('names the six teaching days', () => {
    expect(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map((day) => dayName(day as Parameters<typeof dayName>[0]))).toEqual(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']);
  });

  it('shows General Division for no department', () => {
    expect(departmentLabel(null)).toBe('General Division');
    expect(departmentLabel('  ')).toBe('General Division');
    expect(departmentLabel('Information Systems')).toBe('Information Systems');
  });

  it('picks the college images, with FCAI as the fallback (D31)', () => {
    expect(collegeImages('SCI')).toEqual({ photo: '/img/sci.jpg', logo: '/img/logo-sci.png' });
    expect(collegeImages('XYZ')).toEqual({ photo: '/img/fcai.jpg', logo: '/img/logo-fcai.png' });
    expect(collegeImages(null)).toEqual({ photo: '/img/fcai.jpg', logo: '/img/logo-fcai.png' });
  });

  it('shows — for an empty optional value', () => {
    expect(display(null)).toBe('—');
    expect(display(undefined)).toBe('—');
    expect(display('  ')).toBe('—');
    expect(display(2021)).toBe('2021');
  });
});
