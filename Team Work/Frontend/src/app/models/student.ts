import { AcademicLevel, AcademicStatus, ExamType, MeetingType, StudentActivityType, TermName, WeekDay } from './enums';

export interface DashboardClass {
  startTime: string;
  endTime: string;
  courseCode: string;
  courseName: string;
  activityType: MeetingType;
  instructorName: string;
  roomCode: string;
  isNow: boolean;
}

export interface DashboardNextClass {
  day: WeekDay;
  isTomorrow: boolean;
  startTime: string;
  endTime: string;
  courseCode: string;
  courseName: string;
  activityType: MeetingType;
  instructorName: string;
  roomCode: string;
}

export interface DashboardNextExam {
  examType: ExamType;
  examDate: string;
  startTime: string;
  courseCode: string;
  courseName: string;
  roomCode: string;
  deprived: boolean;
}

export interface DashboardActivity {
  type: StudentActivityType;
  title: string;
  detail: string;
  occurredAt: string;
}

export interface StudentDashboard {
  student: {
    nameEn: string;
    level: AcademicLevel;
    departmentName: string | null;
    collegeCode: string;
    collegeNameEn: string;
  };
  term: { academicYear: string; termName: TermName };
  metrics: {
    cumulativeGPA: number | null;
    gpaChange: number | null;
    attendancePercent: number | null;
    registeredCourses: number;
    creditsEarned: number;
    graduationCredits: number;
    nextExam: DashboardNextExam | null;
  };
  today: DashboardClass[];
  nextClass: DashboardNextClass | null;
  advisor: { name: string; note: string | null } | null;
  activity: DashboardActivity[];
}

export interface StudentProfile {
  role: 'Student';
  loginID: string;
  nameEn: string;
  nameAr: string;
  email: string;
  gender: string;
  nationality: string;
  dateOfBirth: string;
  placeOfBirth: string | null;
  nationalIDMasked: string;
  guardianName: string;
  guardianOccupation: string | null;
  guardianMobile: string;
  city: string;
  address: string | null;
  mobile: string;
  homePhone: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  certificateType: string;
  schoolName: string;
  graduationYear: number;
  previousScore: number;
  collegeCode: string;
  collegeNameEn: string;
  departmentName: string | null;
  level: AcademicLevel;
  academicStatus: AcademicStatus;
  advisorName: string | null;
}

export interface StudentContactUpdate {
  mobile: string;
  address: string | null;
  city: string;
  homePhone: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
}
