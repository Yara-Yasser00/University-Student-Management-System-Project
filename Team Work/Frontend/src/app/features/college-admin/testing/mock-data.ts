import { CollegeLookup, CurrentTerm, CurrentUser, PermissionKey, UserRole } from '../../../models';

export const MOCK_DEMO_PASSWORD = 'demo2025';

export const MOCK_COLLEGE_CODES = ['FCAI', 'EDU', 'ALS', 'SCI', 'TH'] as const;

export const MOCK_USERS: readonly CurrentUser[] = [
  { loginID: 'ST-2021-0842', role: 'Student', personID: 1, nameEn: 'Mariam Khaled Hassan', email: 'mariam.hassan@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ST-2021-0721', role: 'Student', personID: 2, nameEn: 'Salma Younis Maged', email: 'salma.maged@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ST-2022-0356', role: 'Student', personID: 3, nameEn: 'Karim Mostafa Saeed', email: 'karim.saeed@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ST-2022-0589', role: 'Student', personID: 4, nameEn: 'Nada Hesham Fawzy', email: 'nada.fawzy@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ST-2021-0966', role: 'Student', personID: 5, nameEn: 'Ahmed Samir Farag', email: 'ahmed.farag@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ST-2025-0207', role: 'Student', personID: 6, nameEn: 'Yousra Adel Nabil', email: 'yousra.nabil@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ST-2026-0113', role: 'Student', personID: 7, nameEn: 'Hassan Tarek Amin', email: 'hassan.amin@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0048', role: 'Instructor', personID: 101, nameEn: 'Dr. Amr Nassar', email: 'amr.nassar@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0021', role: 'Instructor', personID: 102, nameEn: 'Dr. Tarek Youssef', email: 'tarek.youssef@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0074', role: 'Instructor', personID: 103, nameEn: 'Dr. Mona Fathi', email: 'mona.fathi@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0082', role: 'Instructor', personID: 104, nameEn: 'Dr. Sherif Lotfy', email: 'sherif.lotfy@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0069', role: 'Instructor', personID: 105, nameEn: 'Dr. Hossam Ezz', email: 'hossam.ezz@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0091', role: 'Instructor', personID: 106, nameEn: 'Dr. Hala Sami', email: 'hala.sami@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0095', role: 'Instructor', personID: 107, nameEn: 'Dr. Tarek Mansour', email: 'tarek.mansour@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'INS-0096', role: 'Instructor', personID: 108, nameEn: 'Dr. Dina Farouk', email: 'dina.farouk@hurghada.edu', collegeCode: 'FCAI' },
  { loginID: 'ADM-UNI-001', role: 'UniversityAdmin', personID: 201, nameEn: 'Hany Abbas', email: 'hany.abbas@hurghada.edu', collegeCode: null },
  { loginID: 'ADM-FCAI-012', role: 'CollegeAdmin', personID: 202, nameEn: 'Sara Adel', email: 'sara.adel@hurghada.edu', collegeCode: 'FCAI' },
];

export const MOCK_GENERIC_NAMES: Record<UserRole, string> = {
  Student: 'Demo Student',
  Instructor: 'Demo Instructor',
  CollegeAdmin: 'Demo College Admin',
  UniversityAdmin: 'Demo University Admin',
};

export const MOCK_PERMISSION_DEFAULTS: Record<PermissionKey, boolean> = {
  'student.viewProfile': true,
  'student.editContact': true,
  'student.registerCourses': true,
  'student.printRegistration': true,
  'student.viewSchedule': true,
  'student.viewAttendance': true,
  'student.viewGrades': true,
  'student.viewExams': true,
  'student.downloadTranscript': true,
  'instructor.editContact': true,
  'instructor.recordAttendance': true,
  'instructor.editCompletedAttendance': false,
  'instructor.enterGrades': true,
  'instructor.submitGrades': true,
  'instructor.viewAdvisees': true,
  'instructor.exportRoster': true,
  'college.manageStudents': true,
  'college.manageInstructors': true,
  'college.assignAdvisors': true,
  'college.manageDepartments': true,
  'college.manageCourses': true,
  'college.editRules': true,
  'college.lectureSchedule': true,
  'college.registrationPeriod': true,
  'college.overrideRegistration': true,
  'college.exams': true,
  'college.approveResults': true,
  'college.publishResults': true,
  'college.correctGrades': true,
  'college.viewStatistics': true,
};

export const MOCK_PERMISSION_OVERRIDES: Readonly<Record<string, Partial<Record<PermissionKey, boolean>>>> = {
  'INS-0082': { 'instructor.editContact': false },
  'INS-0091': { 'instructor.viewAdvisees': false },
  'INS-0095': { 'instructor.recordAttendance': false, 'instructor.enterGrades': false, 'instructor.submitGrades': false },
  'INS-0096': { 'instructor.editCompletedAttendance': true },
  'ADM-FCAI-013': {
    'college.manageStudents': false, 'college.manageInstructors': false, 'college.manageDepartments': false, 'college.manageCourses': false,
    'college.lectureSchedule': false, 'college.registrationPeriod': false, 'college.overrideRegistration': false, 'college.editRules': false,
    'college.exams': false, 'college.approveResults': false, 'college.publishResults': false, 'college.correctGrades': false,
  },
};

export function mockPermission(loginID: string, key: PermissionKey): boolean {
  return MOCK_PERMISSION_OVERRIDES[loginID]?.[key] ?? MOCK_PERMISSION_DEFAULTS[key];
}

export const MOCK_CURRENT_TERM: CurrentTerm = { termID: 1, academicYear: '2026/2027', termName: 'First' };

export const MOCK_NOTIFICATIONS: Record<UserRole, readonly { notificationID: number; title: string; body: string; isRead: boolean }[]> = {
  Student: [
    { notificationID: 1, title: 'Registration opens soon', body: 'First Term registration starts 18 October.', isRead: false },
    { notificationID: 2, title: 'IS 301 room confirmed', body: 'Database Systems meets in CS-204.', isRead: false },
    { notificationID: 3, title: 'Advisor note', body: 'Dr. Nassar shared a registration reminder.', isRead: false },
  ],
  Instructor: [
    { notificationID: 4, title: 'Grade submission deadline', body: 'First Term entries are due 12 November.', isRead: false },
    { notificationID: 5, title: 'IS 320 assigned', body: 'Your section meets Sunday and Tuesday.', isRead: false },
    { notificationID: 6, title: 'Room changed', body: 'CS 315 now meets in CS-118.', isRead: true },
  ],
  UniversityAdmin: [
    { notificationID: 7, title: 'College admin review', body: 'Two administrator records need review.', isRead: false },
    { notificationID: 8, title: 'Term setup complete', body: '2026/2027 · First Term is active.', isRead: false },
    { notificationID: 9, title: 'College summary updated', body: 'Sample enrollment figures refreshed.', isRead: true },
  ],
  CollegeAdmin: [
    { notificationID: 10, title: 'Room assignment needed', body: 'One course section needs a room.', isRead: false },
    { notificationID: 11, title: 'Exam timetable review', body: 'Review the draft for room overlaps.', isRead: false },
    { notificationID: 12, title: 'Registration period', body: 'First Term registration is currently open.', isRead: true },
  ],
};

export const MOCK_COLLEGES: readonly CollegeLookup[] = [
  { collegeCode: 'FCAI', nameEn: 'Faculty of Computers & Artificial Intelligence' },
  { collegeCode: 'EDU', nameEn: 'Faculty of Education' },
  { collegeCode: 'ALS', nameEn: 'Faculty of Al-Alsun (Languages)' },
  { collegeCode: 'SCI', nameEn: 'Faculty of Science' },
  { collegeCode: 'TH', nameEn: 'Faculty of Tourism & Hotels' },
];

export interface MockStudentRecord {
  nameAr: string;
  level: 'Freshman' | 'Sophomore' | 'Junior' | 'Senior';
  departmentName: string | null;
  cumulativeGPA: number | null;
  creditsEarned: number;
  advisorName: string;
}

export const MOCK_STUDENT_DEFAULT: MockStudentRecord = {
  nameAr: 'مريم خالد حسن',
  level: 'Junior',
  departmentName: 'Information Systems',
  cumulativeGPA: 3.47,
  creditsEarned: 72,
  advisorName: 'Dr. Amr Nassar',
};

export const MOCK_STUDENT_ACCOUNTS: Readonly<Record<string, Partial<MockStudentRecord>>> = {
  'ST-2021-0721': { nameAr: 'سلمى يونس ماجد', cumulativeGPA: 3.81, creditsEarned: 75 },
  'ST-2022-0356': { nameAr: 'كريم مصطفى سعيد', cumulativeGPA: 2.45, creditsEarned: 72 },
  'ST-2022-0589': { nameAr: 'ندى هشام فوزي', cumulativeGPA: 1.82, creditsEarned: 72 },
  'ST-2026-0113': { nameAr: 'حسن طارق أمين', cumulativeGPA: null, creditsEarned: 0, level: 'Freshman', departmentName: null },
  'ST-2025-0207': { nameAr: 'يسرا عادل نبيل', cumulativeGPA: 2.8, creditsEarned: 33, level: 'Sophomore', departmentName: null },
  'ST-2021-0966': { nameAr: 'أحمد سمير فرج', level: 'Senior', cumulativeGPA: 3.05, creditsEarned: 74, departmentName: 'Computer Science', advisorName: 'Dr. Hossam Ezz' },
};

export function mockMaskedNationalID(nationalID: string): string {
  return `${'•'.repeat(9)}${nationalID.slice(-4)}`;
}

export const MOCK_STUDENT_PROFILE_VALUES = {
  gender: 'Female',
  nationality: 'Egyptian',
  dateOfBirth: '2004-05-18',
  placeOfBirth: 'Alexandria, Egypt',
  nationalIDMasked: mockMaskedNationalID('30405181234567'),
  guardianName: 'Khaled Hassan',
  guardianOccupation: 'Civil Engineer',
  guardianMobile: '+20 102 221 7803',
  certificateType: 'General Secondary – Mathematics',
  schoolName: 'Al Safwa Language School',
  graduationYear: 2021,
  previousScore: 95.6,
  academicStatus: 'Continuing',
} as const;

export const MOCK_STUDENT_CONTACT = {
  mobile: '+20 106 442 9081',
  address: '14 El-Horreya Avenue',
  city: 'Alexandria',
  homePhone: '+20 3 555 0148',
  emergencyName: 'Khaled Hassan',
  emergencyPhone: '+20 102 221 7803',
} as const;

export interface MockCreditLoadRule {
  ruleID: number;
  minGpa: number;
  maxGpa: number;
  maxCreditHours: number;
}
const CREDIT_LOAD_SEED: readonly MockCreditLoadRule[] = [
  { ruleID: 1, minGpa: 0, maxGpa: 1.99, maxCreditHours: 12 },
  { ruleID: 2, minGpa: 2, maxGpa: 2.99, maxCreditHours: 18 },
  { ruleID: 3, minGpa: 3, maxGpa: 4, maxCreditHours: 21 },
];
export const MOCK_CREDIT_LOAD: MockCreditLoadRule[] = CREDIT_LOAD_SEED.map((rule) => ({ ...rule }));
export function resetMockCreditLoad(): void {
  MOCK_CREDIT_LOAD.splice(0, MOCK_CREDIT_LOAD.length, ...CREDIT_LOAD_SEED.map((rule) => ({ ...rule })));
}
