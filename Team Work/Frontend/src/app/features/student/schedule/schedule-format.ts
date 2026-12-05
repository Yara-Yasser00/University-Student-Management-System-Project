import { ScheduleMeeting, WeekDay } from '../../../models';
import { TimetableEvent } from '../../../shared/timetable/timetable';
import { dayName, shortTime } from '../student-format';

const DAY_ORDER: readonly WeekDay[] = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];

export function timeRange(startTime: string, endTime: string): string {
  return `${shortTime(startTime)}–${shortTime(endTime)}`;
}

export function meetingsToEvents(meetings: readonly ScheduleMeeting[]): TimetableEvent[] {
  return [...meetings]
    .sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day) || a.startTime.localeCompare(b.startTime))
    .map((meeting) => {
      const event: TimetableEvent = {
        courseCode: meeting.courseCode,
        courseName: meeting.courseName,
        type: meeting.type,
        day: dayName(meeting.day) ?? meeting.day,
        start: shortTime(meeting.startTime),
        end: shortTime(meeting.endTime),
        instructor: meeting.instructorName,
        room: meeting.roomCode,
      };
      if (meeting.type !== 'Lecture' && meeting.groupNumber !== null) event.group = meeting.groupNumber;
      return event;
    });
}

export interface ScheduleRow {
  event: TimetableEvent;
  daySpan: number;
}

export function scheduleRows(events: readonly TimetableEvent[]): ScheduleRow[] {
  return events.map((event, index) => {
    const first = index === 0 || events[index - 1].day !== event.day;
    return { event, daySpan: first ? events.filter((item) => item.day === event.day).length : 0 };
  });
}

export function acceptedOn(savedAt: string): string {
  return new Date(savedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}
