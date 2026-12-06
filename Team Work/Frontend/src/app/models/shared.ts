import { NotificationType, TermName } from './enums';

export interface AppNotification {
  notificationID: number;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  type?: NotificationType;
}

export interface CurrentTerm {
  termID: number;
  academicYear: string;
  termName: TermName;
}

export function termLabel(term: Pick<CurrentTerm, 'academicYear' | 'termName'>): string {
  return `${term.academicYear} · ${term.termName} Term`;
}

export interface CollegeLookup {
  collegeCode: string;
  nameEn: string;
}
