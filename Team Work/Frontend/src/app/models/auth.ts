import { LoginPortal, UserRole } from './enums';

export interface LoginRequest {
  loginID: string;
  password: string;
  portal: LoginPortal;
}

export interface CurrentUser {
  loginID: string;
  role: UserRole;
  personID: number;
  nameEn: string;
  email: string;
  collegeCode: string | null;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  user: CurrentUser;
}

export const LoginErrorCode = {
  InvalidLoginId: 'invalid_login_id',
  LoginIdRequired: 'login_id_required',
  PasswordRequired: 'password_required',
  InvalidCredentials: 'invalid_credentials',
  AccountInactive: 'account_inactive',
} as const;
export type LoginErrorCode = (typeof LoginErrorCode)[keyof typeof LoginErrorCode];

export interface PermissionState {
  permissionKey: string;
  isEnabled: boolean;
}
