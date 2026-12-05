export const MOCK_ATTENDANCE_DEFAULTS = { warningPercent: 80, deprivationPercent: 75 } as const;

let rules: { warningPercent: number; deprivationPercent: number } = { ...MOCK_ATTENDANCE_DEFAULTS };

export function mockAttendanceRules(): { warningPercent: number; deprivationPercent: number } {
  return rules;
}

export function setMockAttendanceRules(next: { warningPercent: number; deprivationPercent: number }): void {
  rules = { warningPercent: next.warningPercent, deprivationPercent: next.deprivationPercent };
}

export function resetMockAttendanceRules(): void {
  rules = { ...MOCK_ATTENDANCE_DEFAULTS };
}
