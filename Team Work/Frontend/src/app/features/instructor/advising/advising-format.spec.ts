import { adviseeListSample } from '../instructor.testing';
import { adviseeCount, attendanceCardTone, attendancePill, decisionBlock, decisionDate, defaultLevel, filterAdvisees, gpaText, groupLabel } from './advising-format';

describe('advising format', () => {
  it('D75: the default tab is Junior when it has advisees, otherwise the first level with advisees', () => {
    expect(defaultLevel({ Freshman: 2, Sophomore: 4, Junior: 8, Senior: 3 })).toBe('Junior');
    expect(defaultLevel({ Freshman: 0, Sophomore: 4, Junior: 0, Senior: 3 })).toBe('Sophomore');
    expect(defaultLevel({ Freshman: 0, Sophomore: 0, Junior: 0, Senior: 1 })).toBe('Senior');
    expect(defaultLevel({ Freshman: 0, Sophomore: 0, Junior: 0, Senior: 0 })).toBe('Junior');
  });

  it('filters the active tab by name or Student ID, ignoring case', () => {
    const { advisees } = adviseeListSample();
    expect(filterAdvisees(advisees, 'Junior', '').map((item) => item.loginID)).toEqual(['ST-2021-0842', 'ST-2021-0721', 'ST-2021-0587']);
    expect(filterAdvisees(advisees, 'Junior', 'SALMA').map((item) => item.nameEn)).toEqual(['Salma Younis Maged']);
    expect(filterAdvisees(advisees, 'Junior', 'st-2021-0587').map((item) => item.nameEn)).toEqual(['Youssef Ibrahim Saleh']);
    expect(filterAdvisees(advisees, 'Junior', 'Dina')).toEqual([]);
    expect(filterAdvisees(advisees, 'Senior', 'Dina').length).toBe(1);
  });

  it('formats the count, the GPA, the group and the attendance pill', () => {
    expect([adviseeCount(0), adviseeCount(1), adviseeCount(8)]).toEqual(['0 advisees', '1 advisee', '8 advisees']);
    expect([gpaText(3.4), gpaText(null)]).toEqual(['3.40', '—']);
    expect([groupLabel('Section', 2), groupLabel('Lab', 1), groupLabel(null, null)]).toEqual(['Section 2', 'Lab 1', '—']);
    expect(attendancePill(91, 'Good')).toEqual({ text: '91%', className: 'status-active' });
    expect(attendancePill(77, 'Warning')).toEqual({ text: '77%', className: 'status-warn' });
    expect(attendancePill(74, 'AtRisk')).toEqual({ text: '74%', className: 'status-danger' });
    expect(attendancePill(null, null)).toBeNull();
    expect([attendanceCardTone('Good'), attendanceCardTone('Warning'), attendanceCardTone('AtRisk'), attendanceCardTone(null)]).toEqual(['present', 'late', 'absent', 'muted']);
  });

  it('the decision block and the decision date (no time-zone shift)', () => {
    expect(decisionBlock('AwaitingSignature')).toEqual({ className: 'advisee-review-wait', label: 'Awaiting advisor signature' });
    expect(decisionBlock('Approved')).toEqual({ className: 'advisee-review-ok', label: 'Approved by advisor' });
    expect(decisionBlock('ChangesRequested')).toEqual({ className: 'advisee-review-warn', label: 'Changes requested' });
    expect(decisionDate('2026-12-01T23:30:00.000Z')).toBe('01 Dec 2026');
    expect(decisionDate('2026-09-07T08:00:00Z')).toBe('07 Sep 2026');
  });
});
