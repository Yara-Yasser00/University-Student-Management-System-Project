import { ACADEMIC_LEVEL_ORDER, AcademicLevel, AdviseeSummary, AdvisorDecision, AttendanceLevel, GroupType } from '../../../models';
import { attendanceTone } from '../../../shared/format/attendance-tone';
import { EMPTY_VALUE, MONTHS, fixedText, hasNumber, isoDateParts, percentText } from '../../../shared/format/portal-format';
import { StatCardTone } from '../../../shared/stat-card/stat-card';

export function defaultLevel(levelCounts: Record<AcademicLevel, number>): AcademicLevel {
  if (levelCounts.Junior > 0) return 'Junior';
  return ACADEMIC_LEVEL_ORDER.find((level) => levelCounts[level] > 0) ?? 'Junior';
}

export function filterAdvisees(advisees: readonly AdviseeSummary[], level: AcademicLevel, query: string): AdviseeSummary[] {
  const text = query.trim().toLowerCase();
  return advisees.filter((item) => item.level === level && (!text || `${item.nameEn} ${item.loginID}`.toLowerCase().includes(text)));
}

export function adviseeCount(count: number): string {
  return `${count} ${count === 1 ? 'advisee' : 'advisees'}`;
}

export function gpaText(gpa: number | null): string {
  return fixedText(gpa, 2);
}

export function groupLabel(groupType: GroupType | null, groupNumber: number | null): string {
  return groupType === null || groupNumber === null ? EMPTY_VALUE : `${groupType} ${groupNumber}`;
}

export function attendancePill(percent: number | null, status: AttendanceLevel | null): { text: string; className: string } | null {
  const tone = attendanceTone(status);
  if (!hasNumber(percent) || !tone) return null;
  return { text: percentText(percent), className: tone.className };
}

export function attendanceCardTone(status: AttendanceLevel | null): StatCardTone {
  if (status === 'Good') return 'present';
  if (status === 'Warning') return 'late';
  if (status === 'AtRisk') return 'absent';
  return 'muted';
}

export function decisionBlock(decision: AdvisorDecision): { className: string; label: string } {
  if (decision === 'Approved') return { className: 'advisee-review-ok', label: 'Approved by advisor' };
  if (decision === 'ChangesRequested') return { className: 'advisee-review-warn', label: 'Changes requested' };
  return { className: 'advisee-review-wait', label: 'Awaiting advisor signature' };
}

export function decisionDate(isoDateTime: string): string {
  const { year, month, day } = isoDateParts(isoDateTime);
  return `${String(day).padStart(2, '0')} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

export const ADVISOR_NOTE_MAX = 500;
