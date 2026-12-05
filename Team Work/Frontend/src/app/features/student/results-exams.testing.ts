import { ExamItem, GradeScaleRow, ResultTerm, StudentExams, StudentResults } from '../../models';

export const GRADE_SCALE: GradeScaleRow[] = [
  { letter: 'A', minTotal: 90, gradePoints: 4 },
  { letter: 'A−', minTotal: 85, gradePoints: 3.67 },
  { letter: 'B+', minTotal: 80, gradePoints: 3.33 },
  { letter: 'B', minTotal: 75, gradePoints: 3 },
  { letter: 'B−', minTotal: 70, gradePoints: 2.67 },
  { letter: 'C+', minTotal: 65, gradePoints: 2.33 },
  { letter: 'C', minTotal: 60, gradePoints: 2 },
  { letter: 'C−', minTotal: 56, gradePoints: 1.67 },
  { letter: 'D+', minTotal: 53, gradePoints: 1.33 },
  { letter: 'D', minTotal: 50, gradePoints: 1 },
  { letter: 'F', minTotal: 0, gradePoints: 0 },
];

export function publishedTerm(): ResultTerm {
  return {
    termID: 12,
    academicYear: '2025/2026',
    termName: 'Second',
    published: true,
    courses: [
      { offeringID: 1, courseCode: 'CS 210', courseName: 'Data Structures', creditHours: 3, totalScore: 89, letter: 'A−', passed: true },
      { offeringID: 2, courseCode: 'UNI 202', courseName: 'Community Service', creditHours: 0, totalScore: 100, letter: 'P', passed: true },
      { offeringID: 3, courseCode: 'UNI 203', courseName: 'Volunteer Practicum', creditHours: 0, totalScore: 55, letter: 'F', passed: false },
    ],
    registeredHours: 3,
    earnedHours: 3,
    semesterGPA: 3.7,
    cumulativeGPA: 3.615,
  };
}

export function pendingTerm(): ResultTerm {
  return { termID: 13, academicYear: '2026/2027', termName: 'First', published: false, courses: [], registeredHours: null, earnedHours: null, semesterGPA: null, cumulativeGPA: null };
}

export function resultsSample(terms: ResultTerm[] = [{ ...publishedTerm(), termID: 11, termName: 'First' }, publishedTerm(), pendingTerm()]): StudentResults {
  return {
    student: { loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', departmentName: 'Information Systems', level: 'Junior', academicStatus: 'Continuing' },
    terms,
    gradeScale: GRADE_SCALE,
  };
}

export function exam(overrides: Partial<ExamItem>): ExamItem {
  return {
    examID: 1,
    offeringID: 301,
    courseCode: 'IS 301',
    courseName: 'Database Systems',
    examType: 'Midterm',
    examDate: '2026-11-12',
    startTime: '09:00:00',
    endTime: '11:00:00',
    committeeName: 'Committee A',
    roomCode: 'Main Hall 2',
    seatNumber: 'B-24',
    completed: false,
    deprived: false,
    ...overrides,
  };
}

export function examsSample(): StudentExams {
  return {
    student: { loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan' },
    exams: [
      exam({}),
      exam({ examID: 2, courseCode: 'CS 315', courseName: 'Operating Systems', examDate: '2026-11-16', startTime: '11:00:00', endTime: '13:00:00', committeeName: 'Committee B', roomCode: 'CS-118', seatNumber: null }),
      exam({ examID: 3, courseCode: 'IS 320', courseName: 'Systems Analysis & Design', examDate: '2026-10-08', committeeName: 'Committee C', roomCode: 'CS-106', seatNumber: 'A-12', completed: true }),
      exam({ examID: 4, examType: 'Final', examDate: '2027-01-09', endTime: '12:00:00', seatNumber: null }),
      exam({ examID: 5, examType: 'Final', courseCode: 'CS 315', courseName: 'Operating Systems', examDate: '2027-01-12', startTime: '11:00:00', endTime: '14:00:00', committeeName: 'Committee B', roomCode: 'CS-118', seatNumber: null }),
      exam({ examID: 6, examType: 'Final', courseCode: 'AI 220', courseName: 'Applied Machine Learning', examDate: '2027-01-15', startTime: '10:00:00', endTime: '12:00:00', committeeName: 'Committee D', roomCode: 'CS-211', seatNumber: null }),
    ],
  };
}
