import { UserRole } from '../../models';

const ROLE_HOME: Record<UserRole, string> = {
  Student: '/student/dashboard',
  Instructor: '/instructor/dashboard',
  CollegeAdmin: '/admin/college/dashboard',
  UniversityAdmin: '/admin/system/dashboard',
};

export function roleHome(role: UserRole): string {
  return ROLE_HOME[role];
}
