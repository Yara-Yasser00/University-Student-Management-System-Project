import { ActivityType, AttendanceStatus } from '../../../models';
import { AttendanceTone } from '../../../shared/format/attendance-tone';

export { attendanceTone, ringBackground } from '../../../shared/format/attendance-tone';
export type { AttendanceTone } from '../../../shared/format/attendance-tone';

export const NO_STATUS_RING_COLOR = 'hsl(var(--secondary))';

export function combinedLabel(tone: AttendanceTone | null, percent: number): string {
  return tone ? `${tone.label} · ${percent}% combined` : `${percent}% combined`;
}

export function sessionStatusClass(status: AttendanceStatus): 'status-active' | 'status-warn' | 'status-danger' {
  if (status === 'Present') return 'status-active';
  if (status === 'Late') return 'status-warn';
  return 'status-danger';
}

export function activityTab(activityType: ActivityType): 'Section' | 'Lab' | null {
  if (activityType === 'Section' || activityType === 'Lab') return activityType;
  return null;
}

export function totalSessionsHint(activityType: ActivityType): string {
  if (activityType === 'Section') return 'Lectures + sections';
  if (activityType === 'Lab') return 'Lectures + labs';
  return 'Lectures';
}

export function sessionLabel(sessionNumber: number): string {
  return String(sessionNumber).padStart(2, '0');
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function sessionDate(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return `${String(day).padStart(2, '0')} ${MONTHS_SHORT[month - 1]} ${year}`;
}
