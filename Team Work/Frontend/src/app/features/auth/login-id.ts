import { LoginPortal, UserRole } from '../../models';

export const LOGIN_MESSAGES = {
  passwordRequired: 'Enter your password.',
  idRequired: 'Enter your University ID.',
  student: 'Student IDs start with ST-, for example ST-2021-0842.',
  instructor: 'Instructor IDs start with INS-, for example INS-0048.',
  admin: 'Admin IDs start with ADM-UNI- (University Admin) or ADM-<college>- (College Admin).',
} as const;

export type LoginCheck = { role: UserRole } | { error: string };

const COLLEGE_ADMIN_PREFIX = /^ADM-[A-Z0-9]+-/;

export function roleFromId(portal: LoginPortal, rawId: string): LoginCheck {
  const id = rawId.trim().toUpperCase();
  if (!id) return { error: LOGIN_MESSAGES.idRequired };
  if (portal === 'student') return id.startsWith('ST-') ? { role: 'Student' } : { error: LOGIN_MESSAGES.student };
  if (portal === 'instructor') return id.startsWith('INS-') ? { role: 'Instructor' } : { error: LOGIN_MESSAGES.instructor };
  if (id.startsWith('ADM-UNI-')) return { role: 'UniversityAdmin' };
  if (COLLEGE_ADMIN_PREFIX.test(id)) return { role: 'CollegeAdmin' };
  return { error: LOGIN_MESSAGES.admin };
}

export function checkLogin(portal: LoginPortal, rawId: string, password: string): LoginCheck {
  if (!password.trim()) return { error: LOGIN_MESSAGES.passwordRequired };
  return roleFromId(portal, rawId);
}
