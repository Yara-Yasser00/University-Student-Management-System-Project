import {
  LucideAward,
  LucideBarChart3,
  LucideBookOpen,
  LucideBriefcaseBusiness,
  LucideBuilding2,
  LucideCalendarClock,
  LucideCalendarDays,
  LucideClipboardCheck,
  LucideClock3,
  LucideFileText,
  LucideGraduationCap,
  LucideIcon,
  LucideLandmark,
  LucideLayoutDashboard,
  LucideListChecks,
  LucideShieldCheck,
  LucideUserCog,
  LucideUserRound,
  LucideUsers,
  LucideWaypoints,
} from '@lucide/angular';
import { UserRole } from '../models';

export interface NavItem {
  label: string;
  icon: LucideIcon;
  path: string;
}

export const NAV_BY_ROLE: Record<UserRole, readonly NavItem[]> = {
  Student: [
    { label: 'Dashboard', icon: LucideLayoutDashboard, path: '/student/dashboard' },
    { label: 'My profile', icon: LucideUserRound, path: '/student/profile' },
    { label: 'Registration', icon: LucideListChecks, path: '/student/registration' },
    { label: 'Registration form', icon: LucideFileText, path: '/student/registration-form' },
    { label: 'Schedule', icon: LucideCalendarDays, path: '/student/schedule' },
    { label: 'Attendance', icon: LucideClipboardCheck, path: '/student/attendance' },
    { label: 'Academic Results', icon: LucideAward, path: '/student/grades' },
    { label: 'Exam Schedule', icon: LucideClock3, path: '/student/exams' },
    { label: 'Transcript', icon: LucideFileText, path: '/student/transcript' },
  ],
  Instructor: [
    { label: 'Dashboard', icon: LucideLayoutDashboard, path: '/instructor/dashboard' },
    { label: 'My profile', icon: LucideUserRound, path: '/instructor/profile' },
    { label: 'Academic Advising', icon: LucideUsers, path: '/instructor/advising' },
    { label: 'My Courses', icon: LucideBookOpen, path: '/instructor/courses' },
    { label: 'Schedule', icon: LucideCalendarDays, path: '/instructor/schedule' },
    { label: 'Attendance', icon: LucideClipboardCheck, path: '/instructor/attendance' },
    { label: 'Gradebook', icon: LucideAward, path: '/instructor/grades' },
  ],
  UniversityAdmin: [
    { label: 'Dashboard', icon: LucideLayoutDashboard, path: '/admin/system/dashboard' },
    { label: 'My profile', icon: LucideUserRound, path: '/admin/system/profile' },
    { label: 'Colleges', icon: LucideLandmark, path: '/admin/system/colleges' },
    { label: 'College admins', icon: LucideUserCog, path: '/admin/system/college-admins' },
    { label: 'Statistics', icon: LucideBarChart3, path: '/admin/system/statistics' },
    { label: 'Permissions', icon: LucideShieldCheck, path: '/admin/system/permissions' },
  ],
  CollegeAdmin: [
    { label: 'Dashboard', icon: LucideLayoutDashboard, path: '/admin/college/dashboard' },
    { label: 'My profile', icon: LucideUserRound, path: '/admin/college/profile' },
    { label: 'Students', icon: LucideUsers, path: '/admin/college/students' },
    { label: 'Instructors', icon: LucideBriefcaseBusiness, path: '/admin/college/instructors' },
    { label: 'Lecture schedule', icon: LucideCalendarClock, path: '/admin/college/lecture-schedule' },
    { label: 'Registration period', icon: LucideCalendarDays, path: '/admin/college/registration-period' },
    { label: 'Academic rules', icon: LucideShieldCheck, path: '/admin/college/rules' },
    { label: 'Departments', icon: LucideWaypoints, path: '/admin/college/departments' },
    { label: 'Courses', icon: LucideBookOpen, path: '/admin/college/courses' },
    { label: 'Exams', icon: LucideClock3, path: '/admin/college/exams' },
    { label: 'Results', icon: LucideAward, path: '/admin/college/results' },
    { label: 'Statistics', icon: LucideBarChart3, path: '/admin/college/statistics' },
  ],
};

export interface RoleInfo {
  label: string;
  short: string;
  icon: LucideIcon;
}

export const COLLEGE_SCOPE_FALLBACK = 'College scope';

export const ROLE_INFO: Record<UserRole, RoleInfo> = {
  Student: { label: 'Student', short: 'Student portal', icon: LucideGraduationCap },
  Instructor: { label: 'Instructor', short: 'Faculty workspace', icon: LucideBookOpen },
  UniversityAdmin: { label: 'University Admin', short: 'University scope', icon: LucideLandmark },
  CollegeAdmin: { label: 'College Admin', short: COLLEGE_SCOPE_FALLBACK, icon: LucideBuilding2 },
};

export function activeNavItem(items: readonly NavItem[], url: string): NavItem {
  const path = url.split(/[?#]/)[0];
  return items.find((item) => path === item.path || path.startsWith(`${item.path}/`)) ?? items[0];
}

export function navTestId(label: string): string {
  return label.toLowerCase().replaceAll(' ', '-');
}
