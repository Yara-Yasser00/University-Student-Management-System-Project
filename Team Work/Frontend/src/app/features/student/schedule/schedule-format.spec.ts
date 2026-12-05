import { scheduleSample } from '../schedule-attendance.testing';
import { acceptedOn, meetingsToEvents, scheduleRows, timeRange } from './schedule-format';

describe('schedule format', () => {
  it('formats a time range as HH:mm–HH:mm', () => {
    expect(timeRange('09:00:00', '12:00:00')).toBe('09:00–12:00');
  });

  it('sorts the meetings by day (Saturday first) and start time, with full day names', () => {
    const events = meetingsToEvents(scheduleSample().meetings);
    expect(events.map((event) => `${event.day} ${event.start} ${event.courseCode} ${event.type}`)).toEqual([
      'Saturday 13:00 IS 320 Section',
      'Sunday 09:00 IS 301 Lecture',
      'Monday 09:00 CS 315 Lecture',
      'Tuesday 09:00 IS 320 Lecture',
      'Tuesday 13:00 CS 315 Lab',
      'Thursday 13:00 IS 301 Section',
    ]);
  });

  it('maps a meeting to the Timetable event; a Lecture has no group', () => {
    const [section, lecture] = meetingsToEvents(scheduleSample().meetings);
    expect(section).toEqual({ courseCode: 'IS 320', courseName: 'Systems Analysis & Design', type: 'Section', group: 1, day: 'Saturday', start: '13:00', end: '15:00', instructor: 'Eng. Mai Samir', room: 'CS-220' });
    expect(lecture.group).toBeUndefined();
    expect('group' in lecture).toBe(false);
  });

  it('merges the Day cell: the first row of a day gets the number of rows of that day', () => {
    const rows = scheduleRows(meetingsToEvents(scheduleSample().meetings));
    expect(rows.map((row) => row.daySpan)).toEqual([1, 1, 1, 2, 0, 1]);
    expect(scheduleRows([])).toEqual([]);
  });

  it('D44: formats the save time as the prototype (en-GB, medium date, short time)', () => {
    const local = new Date(2026, 11, 1, 9, 30);
    expect(acceptedOn(local.toISOString())).toBe('1 Dec 2026, 09:30');
  });
});
