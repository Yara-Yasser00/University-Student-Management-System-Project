import { ResultTerm } from '../../../models';
import { MOCK_CURRENT_TERM } from './mock-data';
import { MockTermRecord, calculateTerms } from './mock-results-calc';

const FIRST_2025: MockTermRecord = {
  termID: 11,
  academicYear: '2025/2026',
  termName: 'First',
  published: true,
  courses: [
    ['CS 101', 'Introduction to Computing', 3, 92],
    ['MTH 101', 'Calculus I', 3, 78],
    ['HU 101', 'Communication Skills', 2, 87],
  ],
};
const SECOND_2025: MockTermRecord = {
  termID: 12,
  academicYear: '2025/2026',
  termName: 'Second',
  published: true,
  courses: [
    ['CS 210', 'Data Structures', 3, 89],
    ['MTH 201', 'Discrete Mathematics', 3, 84],
    ['IS 215', 'Systems Design', 3, 91],
    ['UNI 202', 'Community Service', 0, 100],
    ['UNI 203', 'Volunteer Practicum', 0, 45],
  ],
};
const CURRENT_PENDING: MockTermRecord = { termID: 13, academicYear: '2026/2027', termName: 'First', published: false, courses: [] };
const CURRENT_PUBLISHED: MockTermRecord = {
  ...CURRENT_PENDING,
  published: true,
  courses: [
    ['IS 301', 'Database Systems', 3, 94],
    ['CS 315', 'Operating Systems', 3, 88],
    ['IS 320', 'Systems Analysis & Design', 3, 91],
    ['MTH 220', 'Linear Algebra', 3, 82],
  ],
};

const term = (termID: number, academicYear: string, termName: 'First' | 'Second', courses: MockTermRecord['courses']): MockTermRecord => ({ termID, academicYear, termName, published: true, courses });
const SENIOR_EIGHT_TERMS: MockTermRecord[] = [
  term(1, '2021/2022', 'First', [['CS 101', 'Introduction to Computing', 3, 88], ['MTH 101', 'Calculus I', 3, 76], ['IS 110', 'Introduction to Information Systems', 3, 82], ['HU 101', 'Communication Skills', 2, 91]]),
  term(2, '2021/2022', 'Second', [['CS 102', 'Programming Fundamentals', 3, 85], ['MTH 102', 'Calculus II', 3, 71], ['PHY 101', 'Physics I', 3, 79], ['HU 102', 'English Language', 2, 87]]),
  term(3, '2022/2023', 'First', [['CS 210', 'Data Structures', 3, 83], ['MTH 220', 'Linear Algebra', 3, 45], ['STA 201', 'Applied Statistics', 3, 77], ['IT 210', 'Network Fundamentals', 3, 80]]),
  term(4, '2022/2023', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 90], ['CS 220', 'Computer Architecture', 3, 74], ['MTH 220', 'Linear Algebra', 3, 68], ['HU 210', 'Academic Writing', 2, 84]]),
  term(5, '2023/2024', 'First', [['CS 315', 'Operating Systems', 3, 81], ['CS 330', 'Design and Analysis of Algorithms', 3, 78], ['AI 201', 'Introduction to Artificial Intelligence', 3, 86], ['IS 301', 'Database Systems', 3, 84]]),
  term(6, '2023/2024', 'Second', [['CS 340', 'Computer Networks', 3, 79], ['CS 350', 'Software Engineering', 3, 88], ['CS 360', 'Theory of Computation', 3, 72], ['HU 220', 'Professional Ethics', 2, 93]]),
  term(7, '2024/2025', 'First', [['CS 410', 'Compiler Design', 3, 75], ['CS 420', 'Distributed Systems', 3, 82], ['AI 330', 'Data Mining', 3, 87], ['CS 430', 'Computer Graphics', 3, 80]]),
  term(8, '2024/2025', 'Second', [['CS 440', 'Cloud Computing', 3, 89], ['CS 450', 'Information Security', 3, 84], ['CS 460', 'Human-Computer Interaction', 2, 91], ['CS 498', 'Graduation Project I', 3, 92]]),
];

const NADA_TERMS: MockTermRecord[] = [
  term(21, '2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 64], ['MTH 101', 'Calculus I', 3, 45], ['HU 101', 'Communication Skills', 2, 77], ['IS 110', 'Introduction to Information Systems', 3, 68]]),
  term(22, '2025/2026', 'Second', [['CS 210', 'Data Structures', 3, 86], ['MTH 101', 'Calculus I', 3, 62], ['IS 215', 'Systems Design', 3, 46], ['HU 102', 'English Language', 2, 63]]),
];

const TERMS_BY_ACCOUNT: Record<string, MockTermRecord[]> = {
  'ST-2022-0589': [...NADA_TERMS, CURRENT_PENDING],
  'ST-2021-0966': [...SENIOR_EIGHT_TERMS, CURRENT_PENDING],
  'ST-2021-0721': [FIRST_2025, SECOND_2025, CURRENT_PUBLISHED],
  'ST-2026-0113': [CURRENT_PENDING],
  'ST-2025-0207': [],
};
const DEFAULT_TERMS = [FIRST_2025, SECOND_2025, CURRENT_PENDING];

export function mockResultTerms(loginID: string): ResultTerm[] {
  return calculateTerms(TERMS_BY_ACCOUNT[loginID] ?? DEFAULT_TERMS);
}

export function mockResultTermsWithCurrent(loginID: string, current: MockTermRecord['courses']): ResultTerm[] {
  if (TERMS_BY_ACCOUNT[loginID] || !current.length) return mockResultTerms(loginID);
  return calculateTerms([FIRST_2025, SECOND_2025, { ...CURRENT_PENDING, published: true, courses: current }]);
}

export function mockEarlierAttempts(loginID: string, courseCode: string): { published: boolean; totalScore: number }[] {
  return (TERMS_BY_ACCOUNT[loginID] ?? DEFAULT_TERMS)
    .filter((record) => !(record.academicYear === MOCK_CURRENT_TERM.academicYear && record.termName === MOCK_CURRENT_TERM.termName))
    .flatMap((record) => record.courses.filter(([code]) => code === courseCode).map(([, , , totalScore]) => ({ published: record.published, totalScore })));
}

function publishedTerms(loginID: string): ResultTerm[] {
  return mockResultTerms(loginID).filter((item) => item.published);
}

export function mockCumulativeGPA(loginID: string): number | null {
  const published = publishedTerms(loginID);
  return published.length ? (published[published.length - 1].cumulativeGPA ?? null) : null;
}

export function mockEarnedHours(loginID: string): number {
  return publishedTerms(loginID).reduce((sum, item) => sum + (item.earnedHours ?? 0), 0);
}
