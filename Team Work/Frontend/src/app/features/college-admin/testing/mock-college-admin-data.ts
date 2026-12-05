import { AcademicLevel, AcademicRank, AcademicStatus, ActivityType, EntityStatus, ExamType, GradeCorrectionRow, ManualOverride, PublicationStatus, RoomType, WeekDay } from '../../../models';
import { mockAdviseeSeeds } from './mock-advising.handlers';
import { MOCK_STUDENT_ACCOUNTS, MOCK_STUDENT_CONTACT, MOCK_STUDENT_PROFILE_VALUES, resetMockCreditLoad } from './mock-data';
import { STUDENT_POOL, TEACHING_COURSES, resetMockGradebooks, seeded, teachingRoster } from './mock-teaching-data';
import { mockAttendanceRules, resetMockAttendanceRules, setMockAttendanceRules } from './mock-attendance-rules';

export const FCAI_NAME = 'Faculty of Computers & Artificial Intelligence';
export const FCAI_DEAN = 'Prof. Khaled Mahmoud';
export const GRADUATION_CREDITS = 132;
export const LEVEL_MIN_CREDITS: Record<AcademicLevel, number> = { Freshman: 0, Sophomore: 30, Junior: 72, Senior: 108 };

export const LOCKED_COLLEGE_ADMIN = 'ADM-FCAI-013';

export interface MockDepartment {
  departmentID: number;
  code: string;
  name: string;
  headStaffID: number | null;
  status: EntityStatus;
}

export interface MockInstructor {
  staffID: number;
  loginID: string;
  nameEn: string;
  nameAr: string;
  nationalID: string;
  email: string;
  mobile: string;
  departmentID: number;
  academicRank: AcademicRank;
  specialization: string | null;
  status: EntityStatus;
}

const RANKS: Record<string, AcademicRank> = { Professor: 'Professor', 'Associate Professor': 'AssociateProfessor', Lecturer: 'Lecturer' };

const INSTRUCTOR_SEED: [number, string, string, string, string, string, string, string][] = [
  [101, 'INS-0048', 'Dr. Amr Nassar', 'د. عمرو نصار', 'IS', 'Associate Professor', 'Database Systems', 'amr.nassar'],
  [110, 'INS-0012', 'Dr. Rania El-Sayed', 'د. رانيا السيد', 'CS', 'Professor', 'Operating Systems', 'rania.elsayed'],
  [111, 'INS-0031', 'Dr. Nader Adel', 'د. نادر عادل', 'IT', 'Associate Professor', 'Network Security', 'nader.adel'],
  [112, 'INS-0057', 'Dr. Nabil Farouk', 'د. نبيل فاروق', 'AI', 'Associate Professor', 'Machine Learning', 'nabil.farouk'],
  [113, 'INS-0063', 'Dr. Laila Mostafa', 'د. ليلى مصطفى', 'IS', 'Lecturer', 'Business Intelligence', 'laila.mostafa'],
  [102, 'INS-0021', 'Dr. Tarek Youssef', 'د. طارق يوسف', 'IS', 'Professor', 'Systems Analysis', 'tarek.youssef'],
  [103, 'INS-0074', 'Dr. Mona Fathi', 'د. منى فتحي', 'CS', 'Lecturer', 'Software Engineering', 'mona.fathi'],
  [105, 'INS-0069', 'Dr. Hossam Ezz', 'د. حسام عز', 'CS', 'Associate Professor', 'Algorithms', 'hossam.ezz'],
  [104, 'INS-0082', 'Dr. Sherif Lotfy', 'د. شريف لطفي', 'IT', 'Lecturer', 'Cryptography', 'sherif.lotfy'],
  [114, 'INS-0088', 'Dr. Dalia Kamel', 'د. داليا كامل', 'AI', 'Lecturer', 'Statistics', 'dalia.kamel'],
  [106, 'INS-0091', 'Dr. Hala Sami', 'د. هالة سامي', 'CS', 'Lecturer', 'Mathematics', 'hala.sami'],
  [107, 'INS-0095', 'Dr. Tarek Mansour', 'د. طارق منصور', 'IS', 'Lecturer', 'E-Business', 'tarek.mansour'],
];

const DEPARTMENT_SEED: MockDepartment[] = [
  { departmentID: 1, code: 'CS', name: 'Computer Science', headStaffID: 110, status: 'Active' },
  { departmentID: 2, code: 'IS', name: 'Information Systems', headStaffID: 101, status: 'Active' },
  { departmentID: 3, code: 'IT', name: 'Information Technology', headStaffID: 111, status: 'Active' },
  { departmentID: 4, code: 'AI', name: 'Artificial Intelligence', headStaffID: 112, status: 'Active' },
];

function instructorPhone(loginID: string): string {
  const n = Number(loginID.slice(-2));
  return `+20 10${loginID.slice(-2)} ${String(100 + n * 7).slice(0, 3)} ${String(4000 + n * 31).slice(0, 4)}`;
}

export function sampleNationalID(birthYear: number, personNumber: number, male: boolean): string {
  const century = birthYear >= 2000 ? '3' : '2';
  const yy = String(birthYear % 100).padStart(2, '0');
  const mm = String((personNumber % 12) + 1).padStart(2, '0');
  const dd = String((Math.floor(personNumber / 12) % 28) + 1).padStart(2, '0');
  const serial = String(personNumber % 1000).padStart(3, '0');
  return `${century}${yy}${mm}${dd}31${serial}${male ? '1' : '2'}5`;
}

function instructorSeed(): MockInstructor[] {
  return INSTRUCTOR_SEED.map(([staffID, loginID, nameEn, nameAr, deptCode, rank, specialization, email]) => ({
    staffID, loginID, nameEn, nameAr,
    nationalID: sampleNationalID(1978, staffID, !/Rania|Laila|Mona|Dalia|Hala/.test(nameEn)),
    email: `${email}@hurghada.edu`,
    mobile: instructorPhone(loginID),
    departmentID: DEPARTMENT_SEED.find((dept) => dept.code === deptCode)!.departmentID,
    academicRank: RANKS[rank],
    specialization,
    status: 'Active' as EntityStatus,
  }));
}

export interface MockCourse {
  courseID: number;
  code: string;
  name: string;
  level: AcademicLevel;
  credits: number;
  activityType: ActivityType;
  prerequisiteCourseID: number | null;
  departmentIDs: number[];
  status: EntityStatus;
  lastTermSuccessRate: number | null;
}

const COURSE_SEED: [string, string, string[], AcademicLevel, number, ActivityType, string | null][] = [
  ['IS 110', 'Introduction to Information Systems', ['IS'], 'Freshman', 3, 'Section', null],
  ['IS 215', 'File Organization', ['IS'], 'Sophomore', 3, 'Lab', 'CS 101'],
  ['IS 230', 'Information Systems Fundamentals', ['IS'], 'Sophomore', 3, 'Section', 'IS 110'],
  ['IS 301', 'Database Systems', ['IS'], 'Junior', 3, 'Section', 'IS 215'],
  ['IS 320', 'Systems Analysis & Design', ['IS'], 'Junior', 3, 'Section', 'IS 230'],
  ['IS 330', 'Business Intelligence', ['IS', 'AI'], 'Junior', 3, 'Section', 'IS 230'],
  ['IS 410', 'Data Warehousing', ['IS'], 'Senior', 2, 'Section', 'IS 301'],
  ['IS 420', 'IT Project Management', ['IS'], 'Senior', 3, 'Section', 'IS 320'],
  ['IS 440', 'E-Business', ['IS'], 'Senior', 3, 'Section', 'IS 230'],
  ['CS 101', 'Introduction to Computing', [], 'Freshman', 3, 'Lab', null],
  ['MTH 101', 'Calculus I', [], 'Freshman', 3, 'Section', null],
  ['CS 210', 'Data Structures', ['CS'], 'Sophomore', 3, 'Lab', 'CS 101'],
  ['CS 240', 'Object-Oriented Programming', ['CS'], 'Sophomore', 3, 'Lab', 'CS 101'],
  ['MTH 220', 'Linear Algebra', [], 'Sophomore', 3, 'Section', 'MTH 101'],
  ['CS 315', 'Operating Systems', ['CS', 'IS'], 'Junior', 3, 'Lab', 'CS 210'],
  ['CS 340', 'Computer Networks', ['CS', 'IT', 'IS'], 'Junior', 3, 'Lab', 'CS 210'],
  ['CS 410', 'Compiler Design', ['CS'], 'Senior', 3, 'Section', 'CS 210'],
  ['HU 101', 'Communication Skills', [], 'Freshman', 2, 'None', null],
  ['IT 210', 'Network Fundamentals', ['IT'], 'Sophomore', 3, 'Lab', 'CS 101'],
  ['IT 320', 'Network Security', ['IT'], 'Junior', 3, 'Lab', 'CS 340'],
  ['IT 330', 'Applied Cryptography', ['IT'], 'Junior', 3, 'Section', 'MTH 220'],
  ['IT 410', 'Information Security', ['IT'], 'Senior', 3, 'Lab', 'IT 320'],
  ['AI 201', 'Introduction to Artificial Intelligence', ['AI'], 'Sophomore', 3, 'Lab', 'CS 101'],
  ['STA 201', 'Applied Statistics', [], 'Sophomore', 3, 'Section', 'MTH 101'],
  ['AI 220', 'Applied Machine Learning', ['AI', 'IS'], 'Junior', 3, 'Lab', 'STA 201'],
  ['AI 330', 'Data Mining', ['AI'], 'Junior', 3, 'Lab', 'STA 201'],
  ['AI 420', 'Deep Learning', ['AI'], 'Senior', 3, 'Lab', 'AI 330'],
];

function courseSeed(): MockCourse[] {
  const idOf = (code: string | null) => (code === null ? null : COURSE_SEED.findIndex((row) => row[0] === code) + 1);
  return COURSE_SEED.map(([code, name, departments, level, credits, activityType, prerequisite], index) => ({
    courseID: index + 1,
    code, name, level, credits, activityType,
    prerequisiteCourseID: idOf(prerequisite),
    departmentIDs: departments.map((deptCode) => DEPARTMENT_SEED.find((dept) => dept.code === deptCode)!.departmentID),
    status: 'Active' as EntityStatus,
    lastTermSuccessRate: seedSuccessRate(code),
  }));
}

const NO_RESULTS_LAST_TERM = new Set(['IS 440', 'CS 410', 'AI 420', 'IT 330']);
function seedSuccessRate(code: string): number | null {
  return NO_RESULTS_LAST_TERM.has(code) ? null : 70 + Math.round(seeded(`${code}-last`)() * 26);
}

export interface MockRoom {
  roomCode: string;
  building: string;
  type: RoomType;
  capacity: number;
  collegeCode: string | null;
}

export const ROOMS: readonly MockRoom[] = [
  ...(['CS-106', 'CS-112', 'CS-118', 'CS-204', 'CS-205', 'CS-206', 'CS-210', 'CS-211', 'CS-220', 'CS-221', 'CS-222'] as const).map((roomCode) => ({
    roomCode, building: 'FCAI Building', type: 'Classroom' as RoomType, capacity: roomCode === 'CS-204' || roomCode === 'CS-118' ? 80 : 60, collegeCode: 'FCAI' as string | null,
  })),
  ...[1, 2, 3, 4].map((n) => ({ roomCode: `CS-Lab ${n}`, building: 'FCAI Building', type: 'Lab' as RoomType, capacity: 30, collegeCode: 'FCAI' as string | null })),
  { roomCode: 'CS-Lab 5', building: 'FCAI Building', type: 'Lab', capacity: 15, collegeCode: 'FCAI' },
  { roomCode: 'Main Hall 1', building: 'Main Building', type: 'LectureHall', capacity: 250, collegeCode: null },
  { roomCode: 'Main Hall 2', building: 'Main Building', type: 'LectureHall', capacity: 250, collegeCode: null },
];

export interface MockAssistant {
  staffID: number;
  nameEn: string;
  departmentID: number;
}

export const ASSISTANTS: readonly MockAssistant[] = [
  { staffID: 501, nameEn: 'Eng. Nour Ashraf', departmentID: 2 },
  { staffID: 502, nameEn: 'Eng. Karim Fathy', departmentID: 1 },
  { staffID: 503, nameEn: 'Eng. Mai Samir', departmentID: 2 },
  { staffID: 504, nameEn: 'Eng. Omar Reda', departmentID: 2 },
  { staffID: 505, nameEn: 'Eng. Salma Adly', departmentID: 4 },
  { staffID: 506, nameEn: 'Eng. Ahmed Fekry', departmentID: 3 },
];
const assistantID = (name: string) => ASSISTANTS.find((item) => item.nameEn === name)!.staffID;
export const assistantName = (staffID: number) => ASSISTANTS.find((item) => item.staffID === staffID)?.nameEn ?? '';

export interface MockOfferingGroup {
  groupID: number;
  groupNumber: number;
  taStaffID: number;
  day: WeekDay;
  start: string;
  roomCode: string;
  seats: number;
}

export interface MockOffering {
  offeringID: number;
  code: string;
  staffID: number;
  day: WeekDay;
  start: string;
  roomCode: string;
  groups: MockOfferingGroup[];
}

const DAY: Record<string, WeekDay> = { Saturday: 'Sat', Sunday: 'Sun', Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu' };

function offeringSeed(): MockOffering[] {
  return [
    ...TEACHING_COURSES.map((item) => ({
      offeringID: item.offeringID, code: item.code, staffID: 101, day: item.lecture.day, start: item.lecture.start, roomCode: item.lecture.roomCode,
      groups: item.groups.map((group) => ({ groupID: group.groupID, groupNumber: group.groupNumber, taStaffID: assistantID(group.assistant), day: group.day, start: group.start, roomCode: group.roomCode, seats: 24 })),
    })),
    ...([
      [220, 'AI 220', 112, 'Wednesday', '09:00', 'CS-211', [['Eng. Salma Adly', 'Thursday', '13:00', 'CS-Lab 2', 3], ['Eng. Salma Adly', 'Tuesday', '15:00', 'CS-Lab 1', 19]]],
      [330, 'IS 330', 113, 'Thursday', '09:00', 'CS-206', [['Eng. Mai Samir', 'Wednesday', '13:00', 'CS-220', 16], ['Eng. Mai Samir', 'Tuesday', '15:00', 'CS-221', 12]]],
      [340, 'CS 340', 111, 'Saturday', '09:00', 'CS-112', [['Eng. Ahmed Fekry', 'Sunday', '13:00', 'CS-Lab 2', 16], ['Eng. Ahmed Fekry', 'Wednesday', '15:00', 'CS-Lab 1', 11]]],
      [240, 'CS 240', 103, 'Sunday', '09:00', 'CS-118', [['Eng. Karim Fathy', 'Tuesday', '09:00', 'CS-Lab 1', 20]]],
      [221, 'MTH 220', 110, 'Monday', '15:00', 'CS-205', [['Eng. Omar Reda', 'Thursday', '13:00', 'CS-220', 10], ['Eng. Omar Reda', 'Sunday', '15:00', 'CS-221', 8]]],
      [201, 'STA 201', 114, 'Tuesday', '12:00', 'CS-106', []],
      [420, 'IS 420', 102, 'Sunday', '12:00', 'CS-206', [['Eng. Mai Samir', 'Monday', '10:00', 'CS-221', 22]]],
      [411, 'IT 410', 104, 'Sunday', '12:00', 'CS-112', []],
      [101, 'MTH 101', 106, 'Sunday', '10:00', 'Main Hall 1', []],
      [110, 'IS 110', 107, 'Tuesday', '09:00', 'Main Hall 2', [['Eng. Nour Ashraf', 'Wednesday', '10:00', 'CS-220', 28]]],
    ] as [number, string, number, string, string, string, [string, string, string, string, number][]][]).map(([offeringID, code, staffID, day, start, roomCode, groups]) => ({
      offeringID, code, staffID, day: DAY[day], start, roomCode,
      groups: groups.map(([taName, groupDay, groupStart, groupRoom, seats], index) => ({
        groupID: offeringID * 10 + index + 1, groupNumber: index + 1, taStaffID: assistantID(taName), day: DAY[groupDay], start: groupStart, roomCode: groupRoom, seats,
      })),
    })),
  ];
}

const GROUPS_WITH_STUDENTS_SEED = [3011, 3012, 3151, 3201, 3401, 1101];

function scheduleStatusSeed(): Record<AcademicLevel, PublicationStatus> {
  return { Freshman: 'Published', Sophomore: 'Published', Junior: 'Published', Senior: 'Draft' };
}

export const MOCK_PERIOD_TODAY = '2026-10-12';

export interface MockRegistrationPeriod {
  opensAt: string | null;
  closesAt: string | null;
  manualOverride: ManualOverride;
}

const PERIOD_SEED: MockRegistrationPeriod = { opensAt: '2026-10-04', closesAt: '2026-10-20', manualOverride: 'None' };

export const REGISTERED_BY_LEVEL: Record<AcademicLevel, number> = { Freshman: 447, Sophomore: 402, Junior: 398, Senior: 377 };

function rulesSeed() {
  resetMockAttendanceRules();
  return {
    levelProgression: { sophomoreCredits: 30, juniorCredits: 72, seniorCredits: 108, graduationCredits: 132 },
    get attendance() {
      return mockAttendanceRules();
    },
    set attendance(value: { warningPercent: number; deprivationPercent: number }) {
      setMockAttendanceRules(value);
    },
  };
}

export function catalogueCourse(code: string): MockCourse {
  return collegeState.courses.find((item) => item.code === code)!;
}

export function lectureEnd(start: string, hours: number): string {
  return `${String(Number(start.slice(0, 2)) + hours).padStart(2, '0')}${start.slice(2, 5)}:00`;
}

export interface MockCollegeStudent {
  studentID: number;
  loginID: string;
  nameEn: string;
  nameAr: string;
  nationalID: string;
  email: string;
  mobile: string;
  gender: string;
  departmentID: number | null;
  level: AcademicLevel;
  advisorStaffID: number | null;
  cumulativeGPA: number | null;
  earnedCredits: number;
  status: EntityStatus;
  guardianName: string;
  guardianOccupation: string | null;
  guardianMobile: string;
  city: string;
  certificateType: string;
  schoolName: string;
  graduationYear: number;
  previousScore: number;
  enrollmentDate?: string;
  academicStatus?: AcademicStatus;
}

const FEMALE = ['Mariam', 'Salma', 'Nada', 'Habiba', 'Rana', 'Laila', 'Farida', 'Menna', 'Jana', 'Malak', 'Yara', 'Hana', 'Nour', 'Dina', 'Aya', 'Rawan', 'Logain', 'Yousra'];
const FRESHMAN_NAMES = ['Rawan Hatem Saeed', 'Marwan Tamer Badr', 'Salma Waleed Hamdy', 'Omar Khaled Fikry', 'Logain Ahmed Ramzy', 'Yassin Mahmoud Diab'];
const FRESHMAN_IDS = ['ST-2023-1304', 'ST-2023-1352', 'ST-2023-1318', 'ST-2023-1325', 'ST-2023-1332', 'ST-2023-1339'];
const FRESHMAN_STUDENT_IDS = [1014, 1015, 3003, 3004, 3005, 3006];
const CITIES = ['Hurghada', 'Cairo', 'Alexandria', 'Qena', 'Sohag', 'Luxor', 'Safaga'];
const SCHOOLS = ['Hurghada Official Language School', 'El Nasr Secondary School', 'Al Safwa Language School', 'Safaga Secondary School', 'Qena Experimental School'];
const OCCUPATIONS = ['Engineer', 'Teacher', 'Accountant', 'Physician', null, 'Hotel Manager', 'Pharmacist'];
const CERTIFICATES = ['General Secondary – Mathematics', 'General Secondary – Science'];

interface StudentBase {
  studentID: number;
  loginID: string;
  nameEn: string;
  level: AcademicLevel;
  departmentName: string | null;
  cumulativeGPA: number | null;
  credits: number | null;
  advisor: string | null;
}

function departmentIdOf(name: string | null): number | null {
  return name ? DEPARTMENT_SEED.find((dept) => dept.name === name)!.departmentID : null;
}

const NAME_TITLES = new Set(['dr', 'prof', 'eng', 'mr', 'mrs', 'ms']);

export function emailBase(nameEn: string): string {
  const parts = nameEn.trim().split(/\s+/).filter(Boolean);
  let start = 0;
  while (start < parts.length && NAME_TITLES.has(parts[start].toLowerCase().replace(/\.$/, ''))) start++;
  const words = parts.slice(start).map((word) => word.toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean);
  if (!words.length) return 'user';
  return words.length === 1 ? words[0] : `${words[0]}.${words[words.length - 1]}`;
}

function studentSeed(): MockCollegeStudent[] {
  const advisees = mockAdviseeSeeds();
  const amr = new Set(advisees.map((item) => item.loginID));
  const tests: StudentBase[] = [
    { studentID: 7, loginID: 'ST-2026-0113', nameEn: 'Hassan Tarek Amin', level: 'Freshman', departmentName: null, cumulativeGPA: null, credits: 0, advisor: 'Dr. Amr Nassar' },
    { studentID: 6, loginID: 'ST-2025-0207', nameEn: 'Yousra Adel Nabil', level: 'Sophomore', departmentName: null, cumulativeGPA: 2.8, credits: 33, advisor: 'Dr. Amr Nassar' },
    { studentID: 5, loginID: 'ST-2021-0966', nameEn: 'Ahmed Samir Farag', level: 'Junior', departmentName: 'Computer Science', cumulativeGPA: 3.05, credits: 74, advisor: 'Dr. Hossam Ezz' },
  ];
  const pool: StudentBase[] = STUDENT_POOL.map((item) => {
    const seed = advisees.find((other) => other.loginID === item.loginID);
    return seed
      ? { studentID: seed.studentID, loginID: seed.loginID, nameEn: seed.nameEn, level: seed.level, departmentName: seed.departmentName, cumulativeGPA: seed.cumulativeGPA, credits: seed.earnedHours, advisor: null }
      : { studentID: item.studentID, loginID: item.loginID, nameEn: item.nameEn, level: item.level, departmentName: item.departmentName, cumulativeGPA: item.cumulativeGPA, credits: null, advisor: null };
  });
  const freshmen: StudentBase[] = FRESHMAN_NAMES.map((nameEn, index) => ({
    studentID: FRESHMAN_STUDENT_IDS[index], loginID: FRESHMAN_IDS[index], nameEn, level: 'Freshman', departmentName: null, cumulativeGPA: null, credits: 0,
    advisor: index % 2 ? 'Dr. Hossam Ezz' : 'Dr. Amr Nassar',
  }));
  const staffOf = (name: string) => INSTRUCTOR_SEED.find((row) => row[2] === name)![0];
  const used = new Set<string>();
  return [...tests, ...pool, ...freshmen].map((item) => {
    const random = seeded(`${item.loginID}-college`);
    const base = item.level === 'Sophomore' ? 48 : item.level === 'Junior' ? 72 : 102;
    const credits = item.credits ?? (item.level === 'Freshman' ? 0 : base + Math.round(random() * 6));
    let advisor: string;
    if (amr.has(item.loginID)) advisor = 'Dr. Amr Nassar';
    else if (item.departmentName === 'Information Systems') advisor = 'Dr. Laila Mostafa';
    else if (item.departmentName === 'Computer Science') advisor = 'Dr. Hossam Ezz';
    else if (item.advisor && item.advisor !== 'Dr. Amr Nassar') advisor = item.advisor;
    else advisor = seeded(`${item.loginID}-advisor`)() > 0.5 ? 'Dr. Hossam Ezz' : 'Dr. Dalia Kamel';
    const mobile = `+20 10${Math.round(random() * 9)} ${Math.round(100 + random() * 899)} ${Math.round(1000 + random() * 8999)}`;
    const words = item.nameEn.split(' ');
    const male = !FEMALE.includes(words[0]);
    let email = emailBase(item.nameEn);
    for (let n = 2; used.has(email); n++) email = `${emailBase(item.nameEn)}${n}`;
    used.add(email);
    const enrolledYear = Number(item.loginID.slice(3, 7));
    const known = MOCK_STUDENT_ACCOUNTS[item.loginID];
    const isMariam = item.loginID === 'ST-2021-0842';
    return {
      studentID: item.studentID,
      loginID: item.loginID,
      nameEn: item.nameEn,
      nameAr: known?.nameAr ?? (isMariam ? 'مريم خالد حسن' : ''),
      nationalID: sampleNationalID(enrolledYear - 18, item.studentID, male),
      email: `${email}@hurghada.edu`,
      mobile: isMariam ? MOCK_STUDENT_CONTACT.mobile : mobile,
      gender: male ? 'Male' : 'Female',
      departmentID: departmentIdOf(item.departmentName),
      level: item.level,
      advisorStaffID: staffOf(advisor),
      cumulativeGPA: item.cumulativeGPA,
      earnedCredits: credits,
      status: 'Active' as EntityStatus,
      guardianName: isMariam ? MOCK_STUDENT_PROFILE_VALUES.guardianName : words.slice(1).join(' '),
      guardianOccupation: isMariam ? MOCK_STUDENT_PROFILE_VALUES.guardianOccupation : OCCUPATIONS[item.studentID % OCCUPATIONS.length],
      guardianMobile: isMariam ? MOCK_STUDENT_PROFILE_VALUES.guardianMobile : `+20 11${item.studentID % 10} ${String(200 + (item.studentID % 700)).padStart(3, '0')} ${String(1000 + ((item.studentID * 37) % 9000))}`,
      city: isMariam ? 'Alexandria' : CITIES[item.studentID % CITIES.length],
      certificateType: isMariam ? MOCK_STUDENT_PROFILE_VALUES.certificateType : CERTIFICATES[item.studentID % CERTIFICATES.length],
      schoolName: isMariam ? MOCK_STUDENT_PROFILE_VALUES.schoolName : SCHOOLS[item.studentID % SCHOOLS.length],
      graduationYear: isMariam ? MOCK_STUDENT_PROFILE_VALUES.graduationYear : enrolledYear,
      previousScore: isMariam ? MOCK_STUDENT_PROFILE_VALUES.previousScore : Math.round((80 + (item.studentID % 19) + ((item.studentID % 10) / 10)) * 10) / 10,
    };
  });
}

export interface MockEnrollment {
  enrollmentID: number;
  studentID: number;
  loginID: string;
  nameEn: string;
  level: AcademicLevel;
  departmentID: number | null;
}

export function offeringRoster(offeringID: number, code: string): MockEnrollment[] {
  const mine = TEACHING_COURSES.find((item) => item.offeringID === offeringID);
  if (mine) {
    return teachingRoster(mine).map((entry) => {
      const student = collegeState.students.find((item) => item.loginID === entry.student.loginID);
      return {
        enrollmentID: entry.enrollmentID, studentID: entry.student.studentID, loginID: entry.student.loginID, nameEn: entry.student.nameEn,
        level: student?.level ?? entry.student.level, departmentID: student ? student.departmentID : null,
      };
    });
  }
  const level = collegeState.courses.find((item) => item.code === code)?.level;
  return collegeState.students
    .filter((item) => item.level === level)
    .map((item, index) => ({ enrollmentID: offeringID * 1000 + index + 1, studentID: item.studentID, loginID: item.loginID, nameEn: item.nameEn, level: item.level, departmentID: item.departmentID }));
}

export function fillSeats(seats: Record<string, string>, roster: readonly MockEnrollment[]): number {
  const used = new Set(Object.values(seats));
  let added = 0;
  for (const student of [...roster].sort((a, b) => a.nameEn.localeCompare(b.nameEn))) {
    if (seats[student.loginID]) continue;
    let n = 1;
    while (used.has(String(n))) n++;
    seats[student.loginID] = String(n);
    used.add(String(n));
    added++;
  }
  return added;
}

export interface MockExam {
  examID: number;
  offeringID: number;
  type: ExamType;
  date: string;
  start: string;
  end: string;
  roomCode: string;
  committee: string;
  headStaffID: number;
  seats: Record<string, string>;
}

const EXAM_SEED: [number, number, ExamType, string, string, string, string, string, number, boolean][] = [
  [1, 301, 'Midterm', '2026-11-12', '09:00', '11:00', 'Main Hall 2', 'Committee A', 102, true],
  [2, 315, 'Midterm', '2026-11-16', '11:00', '13:00', 'CS-118', 'Committee B', 105, false],
  [3, 320, 'Midterm', '2026-10-08', '09:00', '11:00', 'CS-106', 'Committee C', 113, true],
  [21, 340, 'Midterm', '2026-11-12', '10:00', '12:00', 'CS-112', 'Committee D', 114, false],
  [12, 101, 'Midterm', '2026-11-17', '09:00', '11:00', 'Main Hall 1', 'Committee F', 106, true],
  [22, 215, 'Midterm', '2026-11-17', '10:00', '12:00', 'Main Hall 1', 'Committee E', 103, false],
  [13, 110, 'Midterm', '2026-11-19', '11:00', '13:00', 'Main Hall 2', 'Committee G', 107, false],
  [24, 410, 'Midterm', '2026-11-21', '09:00', '11:00', 'CS-204', 'Committee I', 101, false],
  [23, 330, 'Midterm', '2026-11-23', '09:00', '11:00', 'CS-Lab 5', 'Committee H', 113, false],
  [4, 301, 'Final', '2027-01-09', '09:00', '12:00', 'Main Hall 2', 'Committee A', 102, false],
  [5, 315, 'Final', '2027-01-12', '11:00', '14:00', 'CS-118', 'Committee B', 105, false],
  [15, 101, 'Final', '2027-01-13', '09:00', '12:00', 'Main Hall 1', 'Committee F', 106, false],
  [6, 220, 'Final', '2027-01-15', '10:00', '12:00', 'CS-211', 'Committee D', 114, false],
  [16, 110, 'Final', '2027-01-16', '11:00', '14:00', 'Main Hall 2', 'Committee G', 107, false],
];

function examSeed(): MockExam[] {
  return EXAM_SEED.map(([examID, offeringID, type, date, start, end, roomCode, committee, headStaffID, withSeats]) => {
    const seats: Record<string, string> = {};
    if (withSeats) {
      const offering = collegeState.offerings.find((item) => item.offeringID === offeringID)!;
      fillSeats(seats, offeringRoster(offeringID, offering.code));
    }
    return { examID, offeringID, type, date, start, end, roomCode, committee, headStaffID, seats };
  });
}

const examStatusSeed = (): Record<ExamType, PublicationStatus> => ({ Midterm: 'UnpublishedChanges', Final: 'Draft' });

export const collegeState = {
  departments: DEPARTMENT_SEED.map((item) => ({ ...item })),
  instructors: instructorSeed(),
  students: studentSeed(),
  courses: courseSeed(),
  offerings: offeringSeed(),
  groupsWithStudents: new Set<number>(GROUPS_WITH_STUDENTS_SEED),
  scheduleStatus: scheduleStatusSeed(),
  publishedAt: {} as Partial<Record<AcademicLevel, string>>,
  period: { ...PERIOD_SEED } as MockRegistrationPeriod,
  rules: rulesSeed(),
  exams: [] as MockExam[],
  examStatus: examStatusSeed(),
  corrections: new Map<number, GradeCorrectionRow[]>(),
};
collegeState.exams = examSeed();

export function resetMockCollegeAdmin(): void {
  collegeState.departments = DEPARTMENT_SEED.map((item) => ({ ...item }));
  collegeState.instructors = instructorSeed();
  collegeState.students = studentSeed();
  collegeState.courses = courseSeed();
  collegeState.offerings = offeringSeed();
  collegeState.groupsWithStudents = new Set<number>(GROUPS_WITH_STUDENTS_SEED);
  collegeState.scheduleStatus = scheduleStatusSeed();
  collegeState.publishedAt = {};
  collegeState.period = { ...PERIOD_SEED };
  collegeState.rules = rulesSeed();
  resetMockCreditLoad();
  collegeState.exams = examSeed();
  collegeState.examStatus = examStatusSeed();
  collegeState.corrections = new Map();
  resetMockGradebooks();
}

export const LEVEL_TOTALS: Record<AcademicLevel, number> = { Freshman: 512, Sophomore: 468, Junior: 451, Senior: 411 };
export const DEPARTMENT_TOTALS: Record<string, number> = { CS: 241, IS: 263, IT: 186, AI: 172 };
export const OTHER_RESULT_STATUS: Record<string, 'Draft' | 'Submitted' | 'Approved' | 'Returned' | 'Published'> = { 'AI 220': 'Submitted', 'IS 330': 'Published', 'CS 340': 'Approved', 'CS 240': 'Draft', 'MTH 220': 'Submitted', 'STA 201': 'Published', 'IS 420': 'Submitted', 'IT 410': 'Draft', 'MTH 101': 'Published', 'IS 110': 'Submitted' };

