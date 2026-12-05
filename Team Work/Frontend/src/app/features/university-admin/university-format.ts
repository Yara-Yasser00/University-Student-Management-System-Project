import { AdminActivityType, EntityStatus, UniversityAttentionType, UniversityCollegeRecord } from '../../models';
import { COLLEGE_LOGO, COLLEGE_PHOTO } from '../../shared/hero-banner/college-images';
import { EMPTY_VALUE, groupedText } from '../../shared/format/portal-format';
import { countText, registrationSentence } from '../college-admin/college-format';

const CAIRO = 'Africa/Cairo';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function universityCollegeImages(collegeCode: string): { photo: string; logo: string } {
  const known = collegeCode in COLLEGE_PHOTO;
  return {
    photo: known ? COLLEGE_PHOTO[collegeCode as keyof typeof COLLEGE_PHOTO] : '/img/main-building.jpg',
    logo: known ? COLLEGE_LOGO[collegeCode as keyof typeof COLLEGE_LOGO] : COLLEGE_LOGO.HU,
  };
}

function cairoParts(instant: Date): { year: number; month: number; day: number; hours: string; minutes: string } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: CAIRO, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(instant);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return { year: Number(get('year')), month: Number(get('month')), day: Number(get('day')), hours: get('hour'), minutes: get('minute') };
}

const dayKey = (parts: { year: number; month: number; day: number }) => parts.year * 10000 + parts.month * 100 + parts.day;
const dateText = (parts: { year: number; month: number; day: number }) => `${String(parts.day).padStart(2, '0')} ${MONTHS[parts.month - 1]} ${parts.year}`;

export function cairoDateText(iso: string): string {
  const instant = new Date(iso);
  return Number.isNaN(instant.getTime()) ? iso : dateText(cairoParts(instant));
}

export function lastSignInText(iso: string | null, now: Date = new Date()): string {
  if (!iso) return 'Never';
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return iso;
  const when = cairoParts(instant);
  const today = cairoParts(now);
  const yesterday = cairoParts(new Date(now.getTime() - 86_400_000));
  if (dayKey(when) === dayKey(today)) return `Today, ${when.hours}:${when.minutes}`;
  if (dayKey(when) === dayKey(yesterday)) return `Yesterday, ${when.hours}:${when.minutes}`;
  return dateText(when);
}

export function activityTimeText(iso: string): string {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) return iso;
  const when = cairoParts(instant);
  return `${dateText(when)}, ${when.hours}:${when.minutes}`;
}

const ACTIVITY_VERB: Record<AdminActivityType, string> = {
  ResultsApproved: 'Approved results for',
  ResultsPublished: 'Published results for',
  GradeCorrected: 'Corrected grades for',
};

export function activitySentence(type: AdminActivityType, courseCode: string): string {
  return `${ACTIVITY_VERB[type] ?? type} ${courseCode}`;
}

export function attentionRoute(type: UniversityAttentionType, collegeCode: string | null): string {
  if (type === 'CollegeWithoutAdmin') return '/admin/system/college-admins';
  if (type === 'CollegeDeactivated' || !collegeCode) return '/admin/system/colleges';
  return `/admin/system/colleges/${encodeURIComponent(collegeCode)}`;
}

export interface TermStatusRow {
  label: string;
  status: string;
  detail: string;
}

export function termStatusRows(term: UniversityCollegeRecord['termStatus']): TermStatusRow[] {
  const registration = term.registration;
  const unpublished = term.unpublishedScheduleLevels;
  const examsPublished = term.exams.midterm === 'Published' && term.exams.final === 'Published';
  const waiting = term.resultsAwaitingApproval;
  return [
    registration
      ? { label: 'Registration', status: registration.status, detail: registrationSentence({ status: registration.status, manualOverride: 'None', daysUntilChange: registration.daysUntilChange }) }
      : { label: 'Registration', status: 'Closed', detail: 'No registration period set' },
    unpublished > 0 ? { label: 'Lecture schedule', status: 'Draft', detail: `${countText(unpublished, 'level')} unpublished` } : { label: 'Lecture schedule', status: 'Published', detail: 'Published' },
    examsPublished ? { label: 'Exam timetable', status: 'Published', detail: 'Visible to students' } : { label: 'Exam timetable', status: 'Draft', detail: 'Not yet published' },
    waiting > 0 ? { label: 'Results', status: 'Submitted', detail: `${countText(waiting, 'course')} awaiting approval` } : { label: 'Results', status: 'Approved', detail: 'No results waiting' },
  ];
}

export interface ToggleText {
  title: string;
  body: string;
  label: string;
  danger: boolean;
}

export function collegeToggleText(college: { nameEn: string; status: EntityStatus }): ToggleText {
  const deactivate = college.status === 'Active';
  return {
    title: `${deactivate ? 'Deactivate' : 'Activate'} ${college.nameEn}?`,
    body: deactivate
      ? 'Students, instructors and the College Admin of this college will lose access to the portal until it is activated again. Records are kept.'
      : 'Students, instructors and the College Admin will be able to sign in again.',
    label: deactivate ? 'Deactivate' : 'Activate',
    danger: deactivate,
  };
}

export function adminToggleText(admin: { nameEn: string; collegeNameEn: string; status: EntityStatus }): ToggleText {
  const deactivate = admin.status === 'Active';
  return {
    title: `${deactivate ? 'Deactivate' : 'Activate'} ${admin.nameEn}?`,
    body: deactivate ? `${admin.nameEn} will no longer be able to sign in. ${admin.collegeNameEn} will have no active College Admin.` : `${admin.nameEn} will be able to sign in again.`,
    label: deactivate ? 'Deactivate' : 'Activate',
    danger: deactivate,
  };
}

const TITLES = new Set(['dr', 'prof', 'eng', 'mr', 'mrs', 'ms']);

export function adminEmailHint(nameEn: string): string {
  const words = nameEn.trim().split(/\s+/).filter(Boolean);
  let start = 0;
  while (start < words.length && TITLES.has(words[start].toLowerCase().replace(/\.$/, ''))) start++;
  const parts = words.slice(start).map((word) => word.toLowerCase().replace(/[^a-z]/g, '')).filter(Boolean);
  if (!parts.length) return EMPTY_VALUE;
  return `${parts.length === 1 ? parts[0] : `${parts[0]}.${parts[parts.length - 1]}`}@hurghada.edu`;
}

export const formatCount = (value: number | null | undefined) => groupedText(value);
