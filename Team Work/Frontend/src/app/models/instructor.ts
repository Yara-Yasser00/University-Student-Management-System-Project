import { AcademicLevel, AcademicRank, EntityStatus, ExamType, TermName } from './enums';

export interface InstructorLecture {
  startTime: string;
  endTime: string;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
  roomCode: string;
  studentCount: number;
  isNow: boolean;
}

export interface InstructorExam {
  examType: ExamType;
  examDate: string;
  startTime: string;
  endTime: string;
  roomCode: string;
  courseCode: string;
  courseName: string;
  level: AcademicLevel;
}

export interface InstructorDashboard {
  instructor: {
    nameEn: string;
    academicRank: AcademicRank;
    departmentName: string;
    collegeCode: string;
    collegeNameEn: string;
  };
  term: { academicYear: string; termName: TermName };
  today: InstructorLecture[];
  metrics: {
    activeCourses: { courseCode: string }[];
    adviseeCount: number;
    followUpCount: number;
    pendingGradeEntries: number;
    pendingGradeCourses: number;
    nextLecture: { startTime: string; courseName: string; roomCode: string } | null;
  };
  pulse: { lowAttendanceCount: number; lowGpaCount: number; notRegisteredCount: number };
  upcomingExams: InstructorExam[];
}

export interface InstructorProfile {
  role: 'Instructor';
  loginID: string;
  nameEn: string;
  nameAr: string;
  email: string;
  gender: string;
  nationality: string;
  dateOfBirth: string;
  nationalIDMasked: string;
  mobile: string;
  office: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  collegeCode: string;
  collegeNameEn: string;
  departmentName: string;
  academicRank: AcademicRank;
  specialization: string | null;
  status: EntityStatus;
  adviseeCount: number;
}

export interface InstructorContactUpdate {
  mobile: string;
  office: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
}
