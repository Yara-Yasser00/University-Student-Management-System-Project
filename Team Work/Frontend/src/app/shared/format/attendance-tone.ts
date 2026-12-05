import { AttendanceLevel } from '../../models';

export interface AttendanceTone {
  label: string;
  className: 'status-active' | 'status-warn' | 'status-danger';
  color: string;
}

const TONES: Record<AttendanceLevel, AttendanceTone> = {
  Good: { label: 'Good', className: 'status-active', color: 'hsl(150 42% 38%)' },
  Warning: { label: 'Warning', className: 'status-warn', color: 'hsl(37 78% 48%)' },
  AtRisk: { label: 'At risk', className: 'status-danger', color: 'hsl(var(--destructive))' },
};

export function attendanceTone(status: AttendanceLevel | null): AttendanceTone | null {
  if (status === null) return null;
  return TONES[status] ?? TONES.AtRisk;
}

export function ringBackground(percent: number, color: string): string {
  return `conic-gradient(${color} ${percent}%, hsl(var(--secondary)) ${percent}% 100%)`;
}
