import { AcademicLevel, AdviseeCourse, AdviseeList, AdviseeRecord, AdviseeSummary, AdvisorDecision, CurrentUser, GroupType, RegistrationForm, TermName, WeekDay } from '../../../models';
import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import { MOCK_COLLEGES, MOCK_CURRENT_TERM, mockPermission } from './mock-data';
import { fail, MockHandler, MockResult, ok, permissionDisabled } from './mock-http';
import { HEADS, advisorEmail, creditLimit } from './mock-registration.handlers';
import { calculateTerms } from './mock-results-calc';
import { levelOf } from './mock-schedule-attendance.handlers';
import { isDeprived } from './mock-grading';

const REQUIRED_HOURS = 132;
const SAVED_AT = '2026-10-06T08:30:00.000Z';

type CourseRow = [code: string, name: string, credits: number, groupType: GroupType | null, groupNumber: number | null, attendance: number | null];
type TermRow = [academicYear: string, termName: TermName, courses: [code: string, name: string, credits: number, score: number][]];
interface AdviseeSeed {
  studentID: number;
  loginID: string;
  nameEn: string;
  level: AcademicLevel;
  departmentName: string | null;
  cumulativeGPA: number | null;
  earnedHours: number;
  attendance: number | null;
  registered: boolean;
  courses: CourseRow[];
  terms: TermRow[];
}

const ADVISEES: readonly AdviseeSeed[] = [
  { studentID: 1, loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 3.47, earnedHours: 72, attendance: 91, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 2, 85], ['CS 315', 'Operating Systems', 3, 'Lab', 1, 90], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 1, 70], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 88], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 88], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 88]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 78], ['MTH 101', 'Calculus I', 3, 63], ['HU 101', 'Communication Skills', 2, 77]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 80], ['CS 210', 'Data Structures', 3, 65], ['MTH 201', 'Discrete Mathematics', 3, 98]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 84], ['STA 201', 'Applied Statistics', 3, 91], ['IS 230', 'Information Systems Fundamentals', 3, 88]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 74], ['HU 220', 'Professional Ethics', 2, 76], ['MTH 220', 'Linear Algebra', 3, 83]]]] },
  { studentID: 2, loginID: 'ST-2021-0721', nameEn: 'Salma Younis Maged', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 3.81, earnedHours: 74, attendance: 99, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 2, 73], ['CS 315', 'Operating Systems', 3, 'Lab', 2, 97], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 2, 94], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 73], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 71], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 89]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 65], ['MTH 101', 'Calculus I', 3, 87], ['HU 101', 'Communication Skills', 2, 80]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 83], ['CS 210', 'Data Structures', 3, 95], ['MTH 201', 'Discrete Mathematics', 3, 72]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 94], ['STA 201', 'Applied Statistics', 3, 99], ['IS 230', 'Information Systems Fundamentals', 3, 68]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 75], ['HU 220', 'Professional Ethics', 2, 86], ['MTH 220', 'Linear Algebra', 3, 92]]]] },
  { studentID: 1001, loginID: 'ST-2021-0655', nameEn: 'Ahmed Tarek Mansour', level: 'Junior', departmentName: 'Computer Science', cumulativeGPA: 3.88, earnedHours: 76, attendance: 89, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 1, 95], ['CS 315', 'Operating Systems', 3, 'Lab', 1, 74], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 1, 76], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 73], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 73], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 83]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 96], ['MTH 101', 'Calculus I', 3, 98], ['HU 101', 'Communication Skills', 2, 73]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 71], ['CS 210', 'Data Structures', 3, 97], ['MTH 201', 'Discrete Mathematics', 3, 82]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 64], ['STA 201', 'Applied Statistics', 3, 75], ['IS 230', 'Information Systems Fundamentals', 3, 63]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 89], ['HU 220', 'Professional Ethics', 2, 91], ['MTH 220', 'Linear Algebra', 3, 77]]]] },
  { studentID: 1002, loginID: 'ST-2021-0913', nameEn: 'Nada Mohamed Fawzy', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 2.86, earnedHours: 76, attendance: 84, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 2, 99], ['CS 315', 'Operating Systems', 3, 'Lab', 2, 97], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 2, 87], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 70], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 88], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 76]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 81], ['MTH 101', 'Calculus I', 3, 63], ['HU 101', 'Communication Skills', 2, 74]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 80], ['CS 210', 'Data Structures', 3, 94], ['MTH 201', 'Discrete Mathematics', 3, 73]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 81], ['STA 201', 'Applied Statistics', 3, 78], ['IS 230', 'Information Systems Fundamentals', 3, 84]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 90], ['HU 220', 'Professional Ethics', 2, 74], ['MTH 220', 'Linear Algebra', 3, 89]]]] },
  { studentID: 1003, loginID: 'ST-2021-0587', nameEn: 'Youssef Ibrahim Saleh', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 3.14, earnedHours: 77, attendance: 74, registered: false,
    courses: [],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 70], ['MTH 101', 'Calculus I', 3, 70], ['HU 101', 'Communication Skills', 2, 69]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 87], ['CS 210', 'Data Structures', 3, 63], ['MTH 201', 'Discrete Mathematics', 3, 98]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 94], ['STA 201', 'Applied Statistics', 3, 78], ['IS 230', 'Information Systems Fundamentals', 3, 75]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 71], ['HU 220', 'Professional Ethics', 2, 77], ['MTH 220', 'Linear Algebra', 3, 71]]]] },
  { studentID: 1004, loginID: 'ST-2021-0770', nameEn: 'Habiba Sherif Kamal', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 3.71, earnedHours: 73, attendance: 89, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 2, 78], ['CS 315', 'Operating Systems', 3, 'Lab', 2, 74], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 2, 84], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 92], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 79], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 74]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 71], ['MTH 101', 'Calculus I', 3, 98], ['HU 101', 'Communication Skills', 2, 95]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 79], ['CS 210', 'Data Structures', 3, 74], ['MTH 201', 'Discrete Mathematics', 3, 87]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 96], ['STA 201', 'Applied Statistics', 3, 81], ['IS 230', 'Information Systems Fundamentals', 3, 63]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 68], ['HU 220', 'Professional Ethics', 2, 95], ['MTH 220', 'Linear Algebra', 3, 67]]]] },
  { studentID: 1005, loginID: 'ST-2021-0812', nameEn: 'Mostafa Gamal Ali', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 2.67, earnedHours: 73, attendance: 77, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 1, 80], ['CS 315', 'Operating Systems', 3, 'Lab', 1, 82], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 1, 89], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 90], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 90], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 84]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 65], ['MTH 101', 'Calculus I', 3, 87], ['HU 101', 'Communication Skills', 2, 83]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 88], ['CS 210', 'Data Structures', 3, 87], ['MTH 201', 'Discrete Mathematics', 3, 75]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 66], ['STA 201', 'Applied Statistics', 3, 76], ['IS 230', 'Information Systems Fundamentals', 3, 77]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 87], ['HU 220', 'Professional Ethics', 2, 98], ['MTH 220', 'Linear Algebra', 3, 94]]]] },
  { studentID: 1006, loginID: 'ST-2021-0698', nameEn: 'Rana Essam Abdelaziz', level: 'Junior', departmentName: 'Information Systems', cumulativeGPA: 3.43, earnedHours: 76, attendance: 98, registered: true,
    courses: [['IS 301', 'Database Systems', 3, 'Section', 2, 99], ['CS 315', 'Operating Systems', 3, 'Lab', 2, 74], ['IS 320', 'Systems Analysis & Design', 3, 'Section', 2, 75], ['AI 220', 'Applied Machine Learning', 3, 'Lab', 2, 74], ['IS 330', 'Business Intelligence', 3, 'Section', 1, 98], ['CS 340', 'Computer Networks', 3, 'Lab', 1, 91]],
    terms: [['2024/2025', 'First', [['CS 101', 'Introduction to Computing', 3, 97], ['MTH 101', 'Calculus I', 3, 68], ['HU 101', 'Communication Skills', 2, 64]]],
      ['2024/2025', 'Second', [['PHY 101', 'Physics I', 3, 66], ['CS 210', 'Data Structures', 3, 96], ['MTH 201', 'Discrete Mathematics', 3, 66]]],
      ['2025/2026', 'First', [['IS 215', 'File Organization', 3, 89], ['STA 201', 'Applied Statistics', 3, 74], ['IS 230', 'Information Systems Fundamentals', 3, 66]]],
      ['2025/2026', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 79], ['HU 220', 'Professional Ethics', 2, 80], ['MTH 220', 'Linear Algebra', 3, 88]]]] },
  { studentID: 1007, loginID: 'ST-2022-1141', nameEn: 'Malak Osama Helmy', level: 'Sophomore', departmentName: null, cumulativeGPA: 3.81, earnedHours: 51, attendance: null, registered: true,
    courses: [['IS 215', 'File Organization', 3, 'Lab', 2, null], ['CS 240', 'Object-Oriented Programming', 3, 'Lab', 1, null], ['MTH 220', 'Linear Algebra', 3, 'Section', 2, null], ['STA 201', 'Applied Statistics', 3, null, null, null], ['HU 220', 'Professional Ethics', 2, 'Section', 1, null]],
    terms: [['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 65], ['MTH 101', 'Calculus I', 3, 74], ['HU 101', 'Communication Skills', 2, 84]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 88], ['CS 210', 'Data Structures', 3, 77], ['MTH 201', 'Discrete Mathematics', 3, 90]]]] },
  { studentID: 1008, loginID: 'ST-2022-1088', nameEn: 'Adham Sameh Nour', level: 'Sophomore', departmentName: null, cumulativeGPA: 2.65, earnedHours: 54, attendance: 77, registered: false,
    courses: [],
    terms: [['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 75], ['MTH 101', 'Calculus I', 3, 97], ['HU 101', 'Communication Skills', 2, 68]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 73], ['CS 210', 'Data Structures', 3, 69], ['MTH 201', 'Discrete Mathematics', 3, 87]]]] },
  { studentID: 1009, loginID: 'ST-2022-1193', nameEn: 'Yara Mahmoud Abbas', level: 'Sophomore', departmentName: null, cumulativeGPA: 3.56, earnedHours: 52, attendance: 79, registered: true,
    courses: [['IS 215', 'File Organization', 3, 'Lab', 2, 90], ['CS 240', 'Object-Oriented Programming', 3, 'Lab', 1, 98], ['MTH 220', 'Linear Algebra', 3, 'Section', 2, 75], ['STA 201', 'Applied Statistics', 3, null, null, 96], ['HU 220', 'Professional Ethics', 2, 'Section', 1, 89]],
    terms: [['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 83], ['MTH 101', 'Calculus I', 3, 82], ['HU 101', 'Communication Skills', 2, 96]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 92], ['CS 210', 'Data Structures', 3, 91], ['MTH 201', 'Discrete Mathematics', 3, 97]]]] },
  { studentID: 1010, loginID: 'ST-2022-1066', nameEn: 'Mohamed Reda Galal', level: 'Sophomore', departmentName: null, cumulativeGPA: 3.76, earnedHours: 53, attendance: 84, registered: true,
    courses: [['IS 215', 'File Organization', 3, 'Lab', 1, 73], ['CS 240', 'Object-Oriented Programming', 3, 'Lab', 1, 87], ['MTH 220', 'Linear Algebra', 3, 'Section', 2, 71], ['STA 201', 'Applied Statistics', 3, null, null, 90], ['HU 220', 'Professional Ethics', 2, 'Section', 1, 74]],
    terms: [['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 93], ['MTH 101', 'Calculus I', 3, 96], ['HU 101', 'Communication Skills', 2, 77]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 63], ['CS 210', 'Data Structures', 3, 75], ['MTH 201', 'Discrete Mathematics', 3, 70]]]] },
  { studentID: 1011, loginID: 'ST-2020-0452', nameEn: 'Dina Samy Morsy', level: 'Senior', departmentName: 'Information Systems', cumulativeGPA: 3.18, earnedHours: 106, attendance: 88, registered: true,
    courses: [['IS 410', 'Data Warehousing', 2, 'Section', 1, 79], ['IS 420', 'IT Project Management', 3, 'Section', 1, 92], ['IS 430', 'Information Security', 3, 'Lab', 1, 74], ['IS 499', 'Graduation Project I', 3, 'Section', 1, 73], ['IS 440', 'E-Business', 3, 'Section', 2, 87]],
    terms: [['2023/2024', 'First', [['CS 101', 'Introduction to Computing', 3, 76], ['MTH 101', 'Calculus I', 3, 94], ['HU 101', 'Communication Skills', 2, 75]]],
      ['2023/2024', 'Second', [['PHY 101', 'Physics I', 3, 66], ['CS 210', 'Data Structures', 3, 67], ['MTH 201', 'Discrete Mathematics', 3, 98]]],
      ['2024/2025', 'First', [['IS 215', 'File Organization', 3, 66], ['STA 201', 'Applied Statistics', 3, 91], ['IS 230', 'Information Systems Fundamentals', 3, 91]]],
      ['2024/2025', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 77], ['HU 220', 'Professional Ethics', 2, 82], ['MTH 220', 'Linear Algebra', 3, 94]]],
      ['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 74], ['MTH 101', 'Calculus I', 3, 81], ['HU 101', 'Communication Skills', 2, 83]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 82], ['CS 210', 'Data Structures', 3, 69], ['MTH 201', 'Discrete Mathematics', 3, 69]]]] },
  { studentID: 1012, loginID: 'ST-2020-0397', nameEn: 'Tarek Fady Aziz', level: 'Senior', departmentName: 'Information Systems', cumulativeGPA: 2.88, earnedHours: 105, attendance: 94, registered: true,
    courses: [['IS 410', 'Data Warehousing', 2, 'Section', 1, 89], ['IS 420', 'IT Project Management', 3, 'Section', 1, 71], ['IS 430', 'Information Security', 3, 'Lab', 1, 89], ['IS 499', 'Graduation Project I', 3, 'Section', 1, 72], ['IS 440', 'E-Business', 3, 'Section', 2, 97]],
    terms: [['2023/2024', 'First', [['CS 101', 'Introduction to Computing', 3, 63], ['MTH 101', 'Calculus I', 3, 62], ['HU 101', 'Communication Skills', 2, 92]]],
      ['2023/2024', 'Second', [['PHY 101', 'Physics I', 3, 96], ['CS 210', 'Data Structures', 3, 79], ['MTH 201', 'Discrete Mathematics', 3, 66]]],
      ['2024/2025', 'First', [['IS 215', 'File Organization', 3, 76], ['STA 201', 'Applied Statistics', 3, 73], ['IS 230', 'Information Systems Fundamentals', 3, 87]]],
      ['2024/2025', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 76], ['HU 220', 'Professional Ethics', 2, 64], ['MTH 220', 'Linear Algebra', 3, 74]]],
      ['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 80], ['MTH 101', 'Calculus I', 3, 82], ['HU 101', 'Communication Skills', 2, 64]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 73], ['CS 210', 'Data Structures', 3, 86], ['MTH 201', 'Discrete Mathematics', 3, 62]]]] },
  { studentID: 1013, loginID: 'ST-2020-0476', nameEn: 'Mariam Adel Shokry', level: 'Senior', departmentName: 'Information Systems', cumulativeGPA: 3.76, earnedHours: 105, attendance: 79, registered: true,
    courses: [['IS 410', 'Data Warehousing', 2, 'Section', 1, 80], ['IS 420', 'IT Project Management', 3, 'Section', 1, 96], ['IS 430', 'Information Security', 3, 'Lab', 1, 72], ['IS 499', 'Graduation Project I', 3, 'Section', 1, 71], ['IS 440', 'E-Business', 3, 'Section', 2, 92]],
    terms: [['2023/2024', 'First', [['CS 101', 'Introduction to Computing', 3, 93], ['MTH 101', 'Calculus I', 3, 67], ['HU 101', 'Communication Skills', 2, 67]]],
      ['2023/2024', 'Second', [['PHY 101', 'Physics I', 3, 87], ['CS 210', 'Data Structures', 3, 64], ['MTH 201', 'Discrete Mathematics', 3, 80]]],
      ['2024/2025', 'First', [['IS 215', 'File Organization', 3, 80], ['STA 201', 'Applied Statistics', 3, 89], ['IS 230', 'Information Systems Fundamentals', 3, 87]]],
      ['2024/2025', 'Second', [['CS 240', 'Object-Oriented Programming', 3, 90], ['HU 220', 'Professional Ethics', 2, 97], ['MTH 220', 'Linear Algebra', 3, 73]]],
      ['2025/2026', 'First', [['CS 101', 'Introduction to Computing', 3, 68], ['MTH 101', 'Calculus I', 3, 65], ['HU 101', 'Communication Skills', 2, 91]]],
      ['2025/2026', 'Second', [['PHY 101', 'Physics I', 3, 69], ['CS 210', 'Data Structures', 3, 95], ['MTH 201', 'Discrete Mathematics', 3, 85]]]] },
  { studentID: 1014, loginID: 'ST-2023-1304', nameEn: 'Rawan Hatem Saeed', level: 'Freshman', departmentName: null, cumulativeGPA: null, earnedHours: 0, attendance: 75, registered: true,
    courses: [['CS 101', 'Introduction to Computing', 3, 'Lab', 1, 75], ['MTH 101', 'Calculus I', 3, null, null, 73], ['HU 101', 'Communication Skills', 2, null, null, 79]],
    terms: [] },
  { studentID: 1015, loginID: 'ST-2023-1352', nameEn: 'Marwan Tamer Badr', level: 'Freshman', departmentName: null, cumulativeGPA: null, earnedHours: 0, attendance: 78, registered: true,
    courses: [['CS 101', 'Introduction to Computing', 3, 'Lab', 1, 94], ['MTH 101', 'Calculus I', 3, null, null, 74], ['HU 101', 'Communication Skills', 2, null, null, 73]],
    terms: [] },
];

const LEVEL_ORDER: readonly AcademicLevel[] = ['Freshman', 'Sophomore', 'Junior', 'Senior'];
const ADVISEES_SORTED = [...ADVISEES].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.nameEn.localeCompare(b.nameEn));

const MEETINGS: Record<string, { lecture: [WeekDay, string]; groups: [WeekDay, string][] }> = {
  'IS 301': { lecture: ['Sun', '09:00'], groups: [['Tue', '13:00'], ['Thu', '13:00']] },
  'CS 315': { lecture: ['Mon', '09:00'], groups: [['Tue', '13:00'], ['Thu', '13:00']] },
  'IS 320': { lecture: ['Tue', '09:00'], groups: [['Sat', '13:00'], ['Mon', '13:00']] },
  'AI 220': { lecture: ['Wed', '09:00'], groups: [['Thu', '13:00'], ['Tue', '15:00']] },
  'IS 330': { lecture: ['Thu', '09:00'], groups: [['Wed', '13:00'], ['Tue', '15:00']] },
  'CS 340': { lecture: ['Sat', '09:00'], groups: [['Sun', '13:00'], ['Wed', '15:00']] },
  'IS 215': { lecture: ['Mon', '12:00'], groups: [['Wed', '09:00'], ['Wed', '11:00']] },
  'CS 240': { lecture: ['Sun', '09:00'], groups: [['Tue', '09:00']] },
  'MTH 220': { lecture: ['Mon', '15:00'], groups: [['Thu', '13:00'], ['Sun', '15:00']] },
  'STA 201': { lecture: ['Tue', '12:00'], groups: [] },
  'HU 220': { lecture: ['Wed', '12:00'], groups: [['Thu', '10:00']] },
  'IS 410': { lecture: ['Wed', '13:00'], groups: [['Thu', '10:00']] },
  'IS 420': { lecture: ['Sun', '12:00'], groups: [['Mon', '10:00']] },
  'IS 430': { lecture: ['Mon', '09:00'], groups: [['Wed', '11:00']] },
  'IS 499': { lecture: ['Thu', '12:00'], groups: [['Sat', '11:00']] },
  'IS 440': { lecture: ['Sat', '12:00'], groups: [['Sun', '11:00'], ['Tue', '11:00']] },
  'CS 101': { lecture: ['Sat', '09:00'], groups: [['Mon', '09:00']] },
  'MTH 101': { lecture: ['Sun', '10:00'], groups: [] },
  'HU 101': { lecture: ['Mon', '12:00'], groups: [] },
};

const time = (value: string) => `${value}:00`;
const plusHours = (start: string, hours: number) => `${String(Number(start.slice(0, 2)) + hours).padStart(2, '0')}${start.slice(2)}:00`;
const GROUP_HOURS = 2;

interface DecisionState {
  decision: AdvisorDecision;
  advisorNote: string | null;
  decidedAt: string | null;
}
const decisions = new Map<number, DecisionState>();

export function resetMockAdvising(): void {
  decisions.clear();
}

function decisionOf(seed: AdviseeSeed): DecisionState | null {
  if (!seed.registered) return null;
  return decisions.get(seed.studentID) ?? { decision: 'AwaitingSignature', advisorNote: null, decidedAt: null };
}

const status = (percent: number | null) => (percent === null ? null : levelOf(percent));
const deprivedOf = (percent: number | null) => (percent === null ? false : isDeprived(100 - percent, 100));
const collegeName = (code: string | null) => MOCK_COLLEGES.find((college) => college.collegeCode === code)?.nameEn ?? MOCK_COLLEGES[0].nameEn;
const term = () => ({ academicYear: MOCK_CURRENT_TERM.academicYear, termName: MOCK_CURRENT_TERM.termName });
const hoursOf = (seed: AdviseeSeed) => seed.courses.reduce((sum, course) => sum + course[2], 0);

export function mockLevelCounts(): Record<AcademicLevel, number> {
  const counts: Record<AcademicLevel, number> = { Freshman: 0, Sophomore: 0, Junior: 0, Senior: 0 };
  for (const seed of ADVISEES) counts[seed.level]++;
  return counts;
}

export const MOCK_ADVISEE_COUNT = ADVISEES.length;

export function mockAdvisingPulse(): { lowAttendanceCount: number; lowGpaCount: number; notRegisteredCount: number; followUpCount: number } {
  const lowAttendance = (seed: AdviseeSeed) => seed.attendance !== null && seed.attendance < 80;
  return {
    lowAttendanceCount: ADVISEES.filter(lowAttendance).length,
    lowGpaCount: ADVISEES.filter((seed) => seed.cumulativeGPA !== null && seed.cumulativeGPA < 2.5).length,
    notRegisteredCount: ADVISEES.filter((seed) => !seed.registered).length,
    followUpCount: ADVISEES.filter((seed) => lowAttendance(seed) || !seed.registered).length,
  };
}

function summaryOf(seed: AdviseeSeed): AdviseeSummary {
  return {
    studentID: seed.studentID,
    loginID: seed.loginID,
    nameEn: seed.nameEn,
    level: seed.level,
    departmentName: seed.departmentName,
    cumulativeGPA: seed.cumulativeGPA,
    earnedHours: seed.earnedHours,
    attendancePercent: seed.attendance,
    attendanceStatus: status(seed.attendance),
    registered: seed.registered,
  };
}

export function mockAdviseeList(): AdviseeList {
  return { term: term(), requiredHours: REQUIRED_HOURS, levelCounts: mockLevelCounts(), advisees: ADVISEES_SORTED.map(summaryOf) };
}

function currentRowsOf(seed: AdviseeSeed): CourseRow[] {
  if (seed.courses.length) return seed.courses;
  return ADVISEES.find((other) => other.registered && other.level === seed.level && other.courses.length)?.courses ?? [];
}

function mockAdviseeRecord(seed: AdviseeSeed, user: CurrentUser): AdviseeRecord {
  const courses: AdviseeCourse[] = currentRowsOf(seed).map(([courseCode, courseName, creditHours, groupType, groupNumber, attendance]) => ({
    courseCode, courseName, creditHours, groupType, groupNumber, attendancePercent: attendance, attendanceStatus: status(attendance),
    deprived: deprivedOf(attendance),
  }));
  const terms = calculateTerms(seed.terms.map(([academicYear, termName, marks], index) => ({ termID: index + 1, academicYear, termName, published: true, courses: marks })));
  return {
    term: term(),
    student: {
      studentID: seed.studentID,
      loginID: seed.loginID,
      nameEn: seed.nameEn,
      level: seed.level,
      departmentName: seed.departmentName,
      collegeNameEn: collegeName(user.collegeCode),
      academicStatus: 'Continuing',
    },
    progress: { earnedHours: seed.earnedHours, requiredHours: REQUIRED_HOURS, percent: Math.round((seed.earnedHours / REQUIRED_HOURS) * 100) },
    cumulativeGPA: seed.cumulativeGPA,
    registration: { registered: seed.registered, totalRegisteredHours: seed.registered ? hoursOf(seed) : 0, allowedHours: creditLimit(seed.cumulativeGPA).max },
    attendance: { percent: seed.attendance, status: status(seed.attendance) },
    currentCourses: courses,
    previousTerms: terms.map((item) => ({
      academicYear: item.academicYear,
      termName: item.termName,
      courses: item.courses.map((course) => ({ courseCode: course.courseCode, courseName: course.courseName, creditHours: course.creditHours, letter: course.letter, passed: course.passed })),
      semesterGPA: item.semesterGPA ?? 0,
    })),
  };
}

function mockAdviseeForm(seed: AdviseeSeed, user: CurrentUser): RegistrationForm {
  const state = decisionOf(seed);
  const courses = seed.registered ? seed.courses : [];
  return {
    student: {
      studentID: seed.studentID,
      loginID: seed.loginID,
      nameEn: seed.nameEn,
      level: seed.level,
      collegeNameEn: collegeName(user.collegeCode),
      departmentName: seed.departmentName,
      headOfDepartmentName: seed.departmentName ? (HEADS[seed.departmentName] ?? null) : null,
    },
    advisor: { name: user.nameEn, email: user.email || advisorEmail(user.nameEn) },
    cumulativeGPA: seed.cumulativeGPA,
    allowedHours: creditLimit(seed.cumulativeGPA).max,
    registeredHours: courses.reduce((sum, course) => sum + course[2], 0),
    courses: courses.map(([courseCode, courseName, creditHours, groupType, groupNumber]) => {
      const meetings = MEETINGS[courseCode];
      const [day, start] = meetings.lecture;
      const group = groupType && groupNumber ? meetings.groups[groupNumber - 1] : undefined;
      return {
        courseCode,
        courseName,
        creditHours,
        lecture: { day, startTime: time(start), endTime: plusHours(start, creditHours) },
        group: group && groupType && groupNumber ? { groupNumber, groupType, day: group[0], startTime: time(group[1]), endTime: plusHours(group[1], GROUP_HOURS) } : null,
      };
    }),
    decision: state?.decision ?? null,
    advisorNote: state?.advisorNote ?? null,
    savedAt: seed.registered ? SAVED_AT : null,
    decidedAt: state?.decidedAt ?? null,
  };
}

export const ADVISOR_NOTE_MAX = 500;
const DECISIONS: readonly AdvisorDecision[] = ['AwaitingSignature', 'Approved', 'ChangesRequested'];

function saveAdvisorDecision(seed: AdviseeSeed, body: unknown, now = new Date()): MockResult {
  const input = (body ?? {}) as Record<string, unknown>;
  const decision = input['decision'] as AdvisorDecision;
  if (!DECISIONS.includes(decision)) return fail(400, 'validation_error', 'Check the decision.', { decision: 'Choose a valid decision.' });
  const note = typeof input['note'] === 'string' ? input['note'].trim() : '';
  if (decision === 'ChangesRequested' && note.length > ADVISOR_NOTE_MAX) return fail(400, 'validation_error', 'Check the highlighted fields.', { note: `The note must be ${ADVISOR_NOTE_MAX} characters or fewer.` });
  if (decision === 'ChangesRequested' && !note) return fail(400, 'validation_error', 'Check the highlighted fields.', { note: 'Write what the student should change.' });
  if (!seed.registered) return fail(404, 'not_found', 'This student has not saved a registration form for this term.');
  let state: DecisionState;
  if (decision === 'ChangesRequested') {
    state = { decision, advisorNote: note, decidedAt: now.toISOString() };
  } else if (decision === 'Approved') {
    state = { decision, advisorNote: null, decidedAt: now.toISOString() };
  } else {
    state = { decision, advisorNote: null, decidedAt: null };
  }
  decisions.set(seed.studentID, state);
  return ok({ ...state });
}

function asAdvisor(request: Parameters<MockHandler['handle']>[0], run: (user: CurrentUser) => MockResult): MockResult {
  const user = mockUserFromRequest(request);
  if (!user) return unauthorized();
  if (user.role !== 'Instructor') return fail(403, 'forbidden', 'Instructors only.');
  if (!mockPermission(user.loginID, 'instructor.viewAdvisees')) return permissionDisabled();
  return run(user);
}

function withAdvisee(id: string, run: (seed: AdviseeSeed) => MockResult): MockResult {
  const seed = ADVISEES.find((item) => String(item.studentID) === id);
  return seed ? run(seed) : fail(404, 'not_found', 'This student is not one of your advisees.');
}

export const mockAdvisingHandlers: MockHandler[] = [
  { method: 'GET', urlPattern: /^\/instructor\/advisees$/, handle: (request) => asAdvisor(request, () => ok(mockAdviseeList())) },
  {
    method: 'GET',
    urlPattern: /^\/instructor\/advisees\/([^/]+)$/,
    handle: (request, [id]) => asAdvisor(request, (user) => withAdvisee(decodeURIComponent(id), (seed) => ok(mockAdviseeRecord(seed, user)))),
  },
  {
    method: 'GET',
    urlPattern: /^\/instructor\/advisees\/([^/]+)\/registration-form$/,
    handle: (request, [id]) => asAdvisor(request, (user) => withAdvisee(decodeURIComponent(id), (seed) => ok(mockAdviseeForm(seed, user)))),
  },
  {
    method: 'POST',
    urlPattern: /^\/instructor\/advisees\/([^/]+)\/registration-form\/decision$/,
    handle: (request, [id]) => asAdvisor(request, () => withAdvisee(decodeURIComponent(id), (seed) => saveAdvisorDecision(seed, request.body))),
  },
];

export function mockAdviseeSeeds(): { studentID: number; loginID: string; nameEn: string; level: AcademicLevel; departmentName: string | null; cumulativeGPA: number | null; earnedHours: number }[] {
  return ADVISEES.map(({ studentID, loginID, nameEn, level, departmentName, cumulativeGPA, earnedHours }) => ({ studentID, loginID, nameEn, level, departmentName, cumulativeGPA, earnedHours }));
}
