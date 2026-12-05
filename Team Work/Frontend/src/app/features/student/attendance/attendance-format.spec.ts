import { NO_STATUS_RING_COLOR, activityTab, attendanceTone, combinedLabel, ringBackground, sessionDate, sessionLabel, sessionStatusClass, totalSessionsHint } from './attendance-format';

describe('attendance format', () => {
  it('D45: maps each API status to the prototype label, pill and ring colour', () => {
    expect(attendanceTone('Good')).toEqual({ label: 'Good', className: 'status-active', color: 'hsl(150 42% 38%)' });
    expect(attendanceTone('Warning')).toEqual({ label: 'Warning', className: 'status-warn', color: 'hsl(37 78% 48%)' });
    expect(attendanceTone('AtRisk')).toEqual({ label: 'At risk', className: 'status-danger', color: 'hsl(var(--destructive))' });
  });

  it('D47: no status (no recorded session) has no tone, and the badge has no status word', () => {
    expect(attendanceTone(null)).toBeNull();
    expect(combinedLabel(null, 0)).toBe('0% combined');
    expect(combinedLabel(attendanceTone('Good'), 90)).toBe('Good · 90% combined');
    expect(ringBackground(0, NO_STATUS_RING_COLOR)).toBe('conic-gradient(hsl(var(--secondary)) 0%, hsl(var(--secondary)) 0% 100%)');
  });

  it('builds the ring conic-gradient', () => {
    expect(ringBackground(85, 'red')).toBe('conic-gradient(red 85%, hsl(var(--secondary)) 85% 100%)');
  });

  it('colours the session statuses: Present green, Late amber, Absent red', () => {
    expect(sessionStatusClass('Present')).toBe('status-active');
    expect(sessionStatusClass('Late')).toBe('status-warn');
    expect(sessionStatusClass('Absent')).toBe('status-danger');
  });

  it('D46: the second tab and the total hint follow the activity type', () => {
    expect(activityTab('Section')).toBe('Section');
    expect(activityTab('Lab')).toBe('Lab');
    expect(activityTab('None')).toBeNull();
    expect(totalSessionsHint('Section')).toBe('Lectures + sections');
    expect(totalSessionsHint('Lab')).toBe('Lectures + labs');
    expect(totalSessionsHint('None')).toBe('Lectures');
  });

  it('formats the session number and date as the prototype', () => {
    expect(sessionLabel(1)).toBe('01');
    expect(sessionLabel(12)).toBe('12');
    expect(sessionDate('2026-09-26')).toBe('26 Sep 2026');
    expect(sessionDate('2026-10-03')).toBe('03 Oct 2026');
  });
});
