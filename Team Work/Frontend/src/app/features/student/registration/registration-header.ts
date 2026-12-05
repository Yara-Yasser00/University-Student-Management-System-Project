import { RegistrationView } from '../../../models';

export interface RegistrationHeader {
  studentName: string;
  loginID: string;
  departmentName: string | null;
  advisorName: string | null;
}

export function registrationHeader(view: RegistrationView): RegistrationHeader {
  return {
    studentName: view.student?.nameEn ?? '',
    loginID: view.student?.loginID ?? '',
    departmentName: view.student?.departmentName ?? null,
    advisorName: view.advisor?.name ?? null,
  };
}
