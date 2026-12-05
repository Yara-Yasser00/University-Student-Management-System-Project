import {
  AdviseeList,
  AdviseeRecord,
  AdviseeSummary,
  CourseRosterStudent,
  InstructorCourseDetails,
  InstructorCourseList,
  InstructorCourseSummary,
  InstructorDashboard,
  InstructorLecture,
  InstructorProfile,
  InstructorScheduleLecture,
  InstructorScheduleView,
  RegistrationForm,
} from '../../models';

export function lecture(overrides: Partial<InstructorLecture> = {}): InstructorLecture {
  return { startTime: '09:00:00', endTime: '12:00:00', courseCode: 'CS 315', courseName: 'Operating Systems', level: 'Junior', roomCode: 'CS-118', studentCount: 16, isNow: false, ...overrides };
}

export function dashboardSample(overrides: Partial<InstructorDashboard> = {}): InstructorDashboard {
  return {
    instructor: { nameEn: 'Dr. Amr Nassar', academicRank: 'AssociateProfessor', departmentName: 'Information Systems', collegeCode: 'FCAI', collegeNameEn: 'Faculty of Computers & Artificial Intelligence' },
    term: { academicYear: '2026/2027', termName: 'First' },
    today: [lecture({ isNow: true }), lecture({ startTime: '12:00:00', endTime: '15:00:00', courseCode: 'IS 215', courseName: 'File Organization', level: 'Sophomore', roomCode: 'CS-112', studentCount: 8 })],
    metrics: {
      activeCourses: ['IS 301', 'CS 315', 'IS 320', 'IS 215', 'IS 410'].map((courseCode) => ({ courseCode })),
      adviseeCount: 17,
      followUpCount: 7,
      pendingGradeEntries: 25,
      pendingGradeCourses: 3,
      nextLecture: { startTime: '12:00:00', courseName: 'File Organization', roomCode: 'CS-112' },
    },
    pulse: { lowAttendanceCount: 7, lowGpaCount: 0, notRegisteredCount: 2 },
    upcomingExams: [
      { examType: 'Midterm', examDate: '2026-11-12', startTime: '09:00:00', endTime: '11:00:00', roomCode: 'Main Hall 2', courseCode: 'IS 301', courseName: 'Database Systems', level: 'Junior' },
      { examType: 'Midterm', examDate: '2026-11-16', startTime: '11:00:00', endTime: '13:00:00', roomCode: 'CS-118', courseCode: 'CS 315', courseName: 'Operating Systems', level: 'Junior' },
    ],
    ...overrides,
  };
}

export function profileSample(overrides: Partial<InstructorProfile> = {}): InstructorProfile {
  return {
    role: 'Instructor',
    loginID: 'INS-0048',
    nameEn: 'Dr. Amr Nassar',
    nameAr: 'د. عمرو نصار',
    email: 'amr.nassar@hurghada.edu',
    gender: 'Male',
    nationality: 'Egyptian',
    dateOfBirth: '1979-03-03',
    nationalIDMasked: '•••••••••••••',
    mobile: '+20 100 338 4472',
    office: 'Faculty Building B · Room 214',
    emergencyName: 'Heba Nassar',
    emergencyPhone: '+20 111 482 9930',
    collegeCode: 'FCAI',
    collegeNameEn: 'Faculty of Computers & Artificial Intelligence',
    departmentName: 'Information Systems',
    academicRank: 'AssociateProfessor',
    specialization: 'Database Systems & Data Engineering',
    status: 'Active',
    adviseeCount: 17,
    ...overrides,
  };
}

export function advisee(overrides: Partial<AdviseeSummary> = {}): AdviseeSummary {
  return {
    studentID: 1, loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', level: 'Junior', departmentName: 'Information Systems',
    cumulativeGPA: 3.47, earnedHours: 72, attendancePercent: 91, attendanceStatus: 'Good', registered: true, ...overrides,
  };
}

export function adviseeListSample(overrides: Partial<AdviseeList> = {}): AdviseeList {
  return {
    term: { academicYear: '2026/2027', termName: 'First' },
    requiredHours: 132,
    levelCounts: { Freshman: 2, Sophomore: 4, Junior: 8, Senior: 3 },
    advisees: [
      advisee({ studentID: 1101, loginID: 'ST-2023-1352', nameEn: 'Marwan Tamer Badr', level: 'Freshman', departmentName: null, cumulativeGPA: null, earnedHours: 0, attendancePercent: null, attendanceStatus: null }),
      advisee({ studentID: 1102, loginID: 'ST-2022-1088', nameEn: 'Adham Sameh Nour', level: 'Sophomore', departmentName: null, cumulativeGPA: 2.65, earnedHours: 54, attendancePercent: 77, attendanceStatus: 'Warning', registered: false }),
      advisee(),
      advisee({ studentID: 2, loginID: 'ST-2021-0721', nameEn: 'Salma Younis Maged', cumulativeGPA: 3.81, earnedHours: 74, attendancePercent: 99 }),
      advisee({ studentID: 1003, loginID: 'ST-2021-0587', nameEn: 'Youssef Ibrahim Saleh', cumulativeGPA: 3.14, earnedHours: 77, attendancePercent: 74, attendanceStatus: 'AtRisk', registered: false }),
      advisee({ studentID: 1201, loginID: 'ST-2020-0452', nameEn: 'Dina Samy Morsy', level: 'Senior', cumulativeGPA: 3.18, earnedHours: 106, attendancePercent: 88 }),
    ],
    ...overrides,
  };
}

export function adviseeRecordSample(overrides: Partial<AdviseeRecord> = {}): AdviseeRecord {
  return {
    term: { academicYear: '2026/2027', termName: 'First' },
    student: { studentID: 1, loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', level: 'Junior', departmentName: 'Information Systems', collegeNameEn: 'Faculty of Computers & Artificial Intelligence', academicStatus: 'Continuing' },
    progress: { earnedHours: 72, requiredHours: 132, percent: 55 },
    cumulativeGPA: 3.47,
    registration: { registered: true, totalRegisteredHours: 18, allowedHours: 21 },
    attendance: { percent: 91, status: 'Good' },
    currentCourses: [
      { courseCode: 'IS 301', courseName: 'Database Systems', creditHours: 3, groupType: 'Section', groupNumber: 2, attendancePercent: 85, attendanceStatus: 'Good', deprived: false },
      { courseCode: 'IS 320', courseName: 'Systems Analysis & Design', creditHours: 3, groupType: 'Section', groupNumber: 1, attendancePercent: 70, attendanceStatus: 'AtRisk', deprived: true },
      { courseCode: 'STA 201', courseName: 'Applied Statistics', creditHours: 3, groupType: null, groupNumber: null, attendancePercent: null, attendanceStatus: null, deprived: false },
    ],
    previousTerms: [
      { academicYear: '2024/2025', termName: 'First', courses: [{ courseCode: 'CS 101', courseName: 'Introduction to Computing', creditHours: 3, letter: 'B', passed: true }], semesterGPA: 2.6 },
      { academicYear: '2024/2025', termName: 'Second', courses: [{ courseCode: 'CS 210', courseName: 'Data Structures', creditHours: 3, letter: 'A', passed: true }], semesterGPA: 3.24 },
    ],
    ...overrides,
  };
}

export function adviseeFormSample(overrides: Partial<RegistrationForm> = {}): RegistrationForm {
  return {
    student: { studentID: 1, loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', level: 'Junior', collegeNameEn: 'Faculty of Computers & Artificial Intelligence', departmentName: 'Information Systems', headOfDepartmentName: 'Dr. Amr Nassar' },
    advisor: { name: 'Dr. Amr Nassar', email: 'amr.nassar@hurghada.edu' },
    cumulativeGPA: 3.47,
    allowedHours: 21,
    registeredHours: 6,
    courses: [
      { courseCode: 'IS 301', courseName: 'Database Systems', creditHours: 3, lecture: { day: 'Sun', startTime: '09:00:00', endTime: '12:00:00' }, group: { groupNumber: 2, groupType: 'Section', day: 'Thu', startTime: '13:00:00', endTime: '15:00:00' } },
      { courseCode: 'STA 201', courseName: 'Applied Statistics', creditHours: 3, lecture: { day: 'Tue', startTime: '12:00:00', endTime: '15:00:00' }, group: null },
    ],
    decision: 'AwaitingSignature',
    advisorNote: null,
    savedAt: '2026-10-06T08:30:00.000Z',
    decidedAt: null,
    ...overrides,
  };
}

export function courseSummary(overrides: Partial<InstructorCourseSummary> = {}): InstructorCourseSummary {
  return {
    offeringID: 301, courseCode: 'IS 301', courseName: 'Database Systems', creditHours: 3, level: 'Junior', departmentName: 'Information Systems',
    enrolledCount: 16, attendancePercent: 88, lecture: { day: 'Sun', startTime: '09:00:00', endTime: '12:00:00', roomCode: 'CS-204' },
    groupType: 'Section', groupCount: 2, assistantName: 'Eng. Nour Ashraf', ...overrides,
  };
}

export function courseListSample(overrides: Partial<InstructorCourseList> = {}): InstructorCourseList {
  return {
    term: { academicYear: '2026/2027', termName: 'First' },
    courses: [
      courseSummary({ offeringID: 315, courseCode: 'CS 315', courseName: 'Operating Systems', departmentName: 'Computer Science · Information Systems', lecture: { day: 'Mon', startTime: '09:00:00', endTime: '12:00:00', roomCode: 'CS-118' }, groupType: 'Lab', assistantName: 'Eng. Karim Fathy', attendancePercent: 91 }),
      courseSummary({ offeringID: 215, courseCode: 'IS 215', courseName: 'File Organization', level: 'Sophomore', enrolledCount: 8, lecture: { day: 'Mon', startTime: '12:00:00', endTime: '15:00:00', roomCode: 'CS-112' }, groupType: 'Lab', assistantName: 'Eng. Omar Reda' }),
      courseSummary(),
      courseSummary({ offeringID: 410, courseCode: 'IS 410', courseName: 'Data Warehousing', creditHours: 2, level: 'Senior', enrolledCount: 6, lecture: { day: 'Wed', startTime: '13:00:00', endTime: '15:00:00', roomCode: 'CS-204' }, groupCount: 1 }),
    ],
    ...overrides,
  };
}

export function rosterStudent(overrides: Partial<CourseRosterStudent> = {}): CourseRosterStudent {
  return {
    studentID: 1, loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', level: 'Junior', departmentName: 'Information Systems', groupNumber: 2,
    cumulativeGPA: 3.47, attendancePercent: 92, attendanceStatus: 'Good', deprived: false, ...overrides,
  };
}

export function courseDetailsSample(overrides: Partial<InstructorCourseDetails> = {}): InstructorCourseDetails {
  return {
    term: { academicYear: '2026/2027', termName: 'First' },
    course: { offeringID: 301, courseCode: 'IS 301', courseName: 'Database Systems', creditHours: 3, level: 'Junior', departmentName: 'Information Systems' },
    lecture: { day: 'Sun', startTime: '09:00:00', endTime: '12:00:00', roomCode: 'CS-204', instructorName: 'Dr. Amr Nassar' },
    groupType: 'Section',
    groups: [
      { groupNumber: 1, day: 'Tue', startTime: '13:00:00', endTime: '15:00:00', roomCode: 'CS-220', assistantName: 'Eng. Nour Ashraf', studentCount: 2 },
      { groupNumber: 2, day: 'Thu', startTime: '13:00:00', endTime: '15:00:00', roomCode: 'CS-221', assistantName: 'Eng. Nour Ashraf', studentCount: 1 },
    ],
    enrolledCount: 3,
    students: [
      rosterStudent({ studentID: 1001, loginID: 'ST-2021-0655', nameEn: 'Ahmed Tarek Mansour', departmentName: 'Computer Science', groupNumber: 1, cumulativeGPA: 3.88, attendancePercent: 78, attendanceStatus: 'Warning' }),
      rosterStudent(),
      rosterStudent({ studentID: 1003, loginID: 'ST-2021-0587', nameEn: 'Youssef Ibrahim Saleh', groupNumber: 1, cumulativeGPA: null, attendancePercent: null, attendanceStatus: null }),
    ],
    ...overrides,
  };
}

export function scheduleSample(overrides: Partial<InstructorScheduleView> = {}): InstructorScheduleView {
  const lecture = (offeringID: number, courseCode: string, courseName: string, level: InstructorScheduleLecture['level'], day: InstructorScheduleLecture['day'], startTime: string, endTime: string, roomCode: string): InstructorScheduleLecture =>
    ({ offeringID, courseCode, courseName, level, day, startTime, endTime, roomCode });
  return {
    term: { academicYear: '2026/2027', termName: 'First' },
    instructor: { nameEn: 'Dr. Amr Nassar', loginID: 'INS-0048', departmentName: 'Information Systems', academicRank: 'AssociateProfessor' },
    lectures: [
      lecture(301, 'IS 301', 'Database Systems', 'Junior', 'Sun', '09:00:00', '12:00:00', 'CS-204'),
      lecture(315, 'CS 315', 'Operating Systems', 'Junior', 'Mon', '09:00:00', '12:00:00', 'CS-118'),
      lecture(320, 'IS 320', 'Systems Analysis & Design', 'Junior', 'Tue', '09:00:00', '12:00:00', 'CS-106'),
      lecture(215, 'IS 215', 'File Organization', 'Sophomore', 'Mon', '12:00:00', '15:00:00', 'CS-112'),
      lecture(410, 'IS 410', 'Data Warehousing', 'Senior', 'Wed', '13:00:00', '15:00:00', 'CS-204'),
    ],
    ...overrides,
  };
}
