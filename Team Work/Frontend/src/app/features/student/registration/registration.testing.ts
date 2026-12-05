import { AcademicLevel, ActivityType, AvailableCourse, RegistrationView, WeekDay } from '../../../models';

type G = [groupID: number, groupNumber: number, day: WeekDay, start: string, end: string, seatsLeft: number];

export function course(
  offeringID: number,
  courseCode: string,
  courseName: string,
  level: AcademicLevel,
  activityType: ActivityType,
  lecture: [WeekDay, string, string],
  groups: G[],
  timesFailed = 0,
): AvailableCourse {
  return {
    offeringID,
    courseCode,
    courseName,
    creditHours: 3,
    level,
    activityType,
    lecture: { day: lecture[0], startTime: `${lecture[1]}:00`, endTime: `${lecture[2]}:00`, roomCode: 'CS-204', instructorName: 'Dr. Amr Nassar' },
    groups: groups.map(([groupID, groupNumber, day, start, end, seatsLeft]) => ({
      groupID,
      groupNumber,
      groupType: activityType === 'Lab' ? 'Lab' : 'Section',
      day,
      startTime: `${start}:00`,
      endTime: `${end}:00`,
      roomCode: 'CS-220',
      taName: 'Eng. Nour Ashraf',
      seatsLeft,
    })),
    timesFailed,
    isRegistered: false,
    enrollmentID: null,
  };
}

export function sampleCourses(): AvailableCourse[] {
  return [
    course(301, 'IS 301', 'Database Systems', 'Junior', 'Section', ['Sun', '09:00', '12:00'], [[3011, 1, 'Tue', '13:00', '15:00', 0], [3012, 2, 'Thu', '13:00', '15:00', 7]]),
    course(315, 'CS 315', 'Operating Systems', 'Junior', 'Lab', ['Mon', '09:00', '12:00'], [[3151, 1, 'Tue', '13:00', '15:00', 18], [3152, 2, 'Thu', '13:00', '15:00', 0]]),
    course(320, 'IS 320', 'Systems Analysis & Design', 'Junior', 'Section', ['Tue', '09:00', '12:00'], [[3201, 1, 'Sat', '13:00', '15:00', 14], [3202, 2, 'Mon', '13:00', '15:00', 22]]),
    course(220, 'AI 220', 'Applied Machine Learning', 'Junior', 'Lab', ['Wed', '09:00', '12:00'], [[2201, 1, 'Thu', '13:00', '15:00', 3], [2202, 2, 'Tue', '15:00', '17:00', 19]]),
    course(330, 'IS 330', 'Business Intelligence', 'Junior', 'Section', ['Thu', '09:00', '12:00'], [[3301, 1, 'Wed', '13:00', '15:00', 16], [3302, 2, 'Tue', '15:00', '17:00', 12]]),
    course(221, 'MTH 220', 'Linear Algebra', 'Sophomore', 'Section', ['Mon', '15:00', '18:00'], [[2211, 1, 'Thu', '13:00', '15:00', 10], [2212, 2, 'Sun', '15:00', '17:00', 8]], 1),
    course(201, 'STA 201', 'Applied Statistics', 'Sophomore', 'None', ['Tue', '12:00', '15:00'], []),
  ];
}

export function sampleView(registered: Record<number, [number, number | null]> = { 301: [1, 3012], 315: [2, 3151], 320: [3, 3201] }): RegistrationView {
  const available = sampleCourses().map((item) =>
    registered[item.offeringID] ? { ...item, isRegistered: true, enrollmentID: registered[item.offeringID][0] } : item,
  );
  const list = available.filter((item) => registered[item.offeringID]);
  return {
    status: 'Open',
    opensAt: '2026-10-04',
    closesAt: '2026-10-20',
    creditLimit: { max: 21, bandLabel: 'GPA 3.00 and above' },
    cumulativeGPA: 3.47,
    level: 'Junior',
    totalRegisteredHours: list.length * 3,
    registered: list.map((item) => {
      const [enrollmentID, groupID] = registered[item.offeringID];
      const group = item.groups.find((entry) => entry.groupID === groupID);
      return {
        enrollmentID,
        offeringID: item.offeringID,
        courseCode: item.courseCode,
        courseName: item.courseName,
        creditHours: item.creditHours,
        groupID: group?.groupID ?? null,
        groupNumber: group?.groupNumber ?? null,
        groupType: group?.groupType ?? null,
      };
    }),
    available,
    student: { loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', departmentName: 'Information Systems' },
    advisor: { name: 'Dr. Amr Nassar' },
  };
}
