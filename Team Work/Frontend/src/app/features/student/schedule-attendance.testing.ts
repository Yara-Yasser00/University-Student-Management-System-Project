import { AttendanceCourse, AttendanceSession, ScheduleMeeting, ScheduleView } from '../../models';

function meeting(code: string, name: string, type: ScheduleMeeting['type'], groupNumber: number | null, day: ScheduleMeeting['day'], start: string, end: string, room: string, person: string): ScheduleMeeting {
  return { offeringID: 1, courseCode: code, courseName: name, type, groupNumber, day, startTime: `${start}:00`, endTime: `${end}:00`, roomCode: room, instructorName: person };
}

export function scheduleSample(): ScheduleView {
  return {
    student: { loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', departmentName: 'Information Systems', level: 'Junior' },
    advisor: { name: 'Dr. Amr Nassar', email: 'amr.nassar@hurghada.edu' },
    registrationSavedAt: null,
    meetings: [
      meeting('IS 301', 'Database Systems', 'Section', 2, 'Thu', '13:00', '15:00', 'CS-221', 'Eng. Nour Ashraf'),
      meeting('IS 320', 'Systems Analysis & Design', 'Lecture', null, 'Tue', '09:00', '12:00', 'CS-106', 'Dr. Amr Nassar'),
      meeting('CS 315', 'Operating Systems', 'Lab', 1, 'Tue', '13:00', '15:00', 'CS-Lab 2', 'Eng. Karim Fathy'),
      meeting('IS 301', 'Database Systems', 'Lecture', null, 'Sun', '09:00', '12:00', 'CS-204', 'Dr. Amr Nassar'),
      meeting('IS 320', 'Systems Analysis & Design', 'Section', 1, 'Sat', '13:00', '15:00', 'CS-220', 'Eng. Mai Samir'),
      meeting('CS 315', 'Operating Systems', 'Lecture', null, 'Mon', '09:00', '12:00', 'CS-118', 'Dr. Amr Nassar'),
    ],
  };
}

function session(sessionType: AttendanceSession['sessionType'], sessionNumber: number, sessionDate: string, status: AttendanceSession['status']): AttendanceSession {
  const lecture = sessionType === 'Lecture';
  return { sessionType, sessionNumber, sessionDate, startTime: lecture ? '09:00:00' : '13:00:00', endTime: lecture ? '12:00:00' : '15:00:00', status };
}

export function attendanceCourse(overrides: Partial<AttendanceCourse> = {}): AttendanceCourse {
  return {
    offeringID: 301,
    courseCode: 'IS 301',
    courseName: 'Database Systems',
    creditHours: 3,
    activityType: 'Section',
    percent: 75,
    status: 'Warning',
    deprived: false,
    present: 2,
    late: 1,
    absent: 1,
    attended: 3,
    total: 4,
    sessions: [
      session('Lecture', 1, '2026-09-27', 'Present'),
      session('Lecture', 2, '2026-10-04', 'Late'),
      session('Section', 1, '2026-10-08', 'Absent'),
      session('Lecture', 3, '2026-10-11', 'Present'),
    ],
    ...overrides,
  };
}
