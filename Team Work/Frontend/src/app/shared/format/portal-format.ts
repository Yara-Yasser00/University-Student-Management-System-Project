import { COLLEGE_LOGO, COLLEGE_PHOTO, CollegeImageCode } from '../hero-banner/college-images';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const EMPTY_VALUE = '—';

export const GENERAL_DIVISION = 'General Division';

export function departmentLabel(departmentName: string | null): string {
  return departmentName?.trim() ? departmentName.trim() : GENERAL_DIVISION;
}

export function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function weekdayName(date: Date): string {
  return WEEKDAYS[date.getDay()];
}

export function dateLine(date: Date, academicYear: string, termName: string): string {
  return `${weekdayName(date)}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()} · ${academicYear} · ${termName} Term`;
}

export function collegeImages(collegeCode: string | null): { photo: string; logo: string } {
  const code = (collegeCode && collegeCode in COLLEGE_PHOTO ? collegeCode : 'FCAI') as CollegeImageCode;
  return { photo: COLLEGE_PHOTO[code], logo: COLLEGE_LOGO[code] };
}

export function shortTime(time: string): string {
  return time.slice(0, 5);
}

export function longDate(isoDate: string): string {
  const { year, month, day } = isoDateParts(isoDate);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function countText(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function display(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return EMPTY_VALUE;
  const text = String(value).trim();
  return text ? text : EMPTY_VALUE;
}

export function withoutTitle(name: string): string {
  return name.trim().split(/\s+/).filter((word) => !word.endsWith('.')).join(' ') || name.trim();
}

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function isoDateParts(isoDate: string): { year: number; month: number; day: number; weekday: number } {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, month, day, weekday };
}

export function examDate(isoDate: string): string {
  const { year, month, day, weekday } = isoDateParts(isoDate);
  return `${WEEKDAYS_SHORT[weekday]}, ${String(day).padStart(2, '0')} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

export function examDateBox(isoDate: string): { month: string; day: string; year: string } {
  const { year, month, day } = isoDateParts(isoDate);
  return { month: MONTHS[month - 1].slice(0, 3).toUpperCase(), day: String(day).padStart(2, '0'), year: String(year) };
}

export function hasNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function fixedText(value: number | null | undefined, decimals = 2): string {
  return hasNumber(value) ? value.toFixed(decimals) : EMPTY_VALUE;
}

export function groupedText(value: number | null | undefined): string {
  return hasNumber(value) ? value.toLocaleString('en-US') : EMPTY_VALUE;
}

export function percentText(value: number | null | undefined): string {
  return hasNumber(value) ? `${Math.round(value)}%` : EMPTY_VALUE;
}
