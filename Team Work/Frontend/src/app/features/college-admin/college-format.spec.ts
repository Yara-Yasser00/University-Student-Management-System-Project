import { sameLevelCoursesClash } from '../../models';
import { ATTENTION_ROUTE, countText, firstFreeGroupSlot, firstFreeLectureSlot, gpaText, lectureSlot, loadError, registrationSentence, writeError } from './college-format';

describe('college format', () => {
  describe('level rule of 4 Dec 2026 in the free-slot pickers', () => {
    const booking = (departmentIDs: number[], day: 'Thu' | 'Sat' = 'Thu') => [{ kind: 'Lecture', level: 'Senior' as const, departmentIDs, day, startTime: '08:00:00', endTime: '11:00:00', roomCode: 'R1', staffID: 1 }];

    it('the rule: a shared department or a general course clashes, no shared department does not', () => {
      expect(sameLevelCoursesClash([1, 2], [2, 3])).toBe(true);
      expect(sameLevelCoursesClash([1], [2])).toBe(false);
      expect(sameLevelCoursesClash([], [2])).toBe(true);
      expect(sameLevelCoursesClash([1], [])).toBe(true);
    });

    it('shared department: the lecture and the group skip the busy slot', () => {
      expect(firstFreeLectureSlot(booking([1]), 'Senior', [1, 4], 2, 'R2', 3)).toEqual({ day: 'Thu', start: '11:00' });
      expect(firstFreeGroupSlot(booking([1], 'Sat'), 'Senior', [1], 2, 'R2')).toEqual({ day: 'Sun', start: '08:00' });
    });

    it('no shared department: the slot stays free', () => {
      expect(firstFreeLectureSlot(booking([1]), 'Senior', [2], 2, 'R2', 3)).toEqual({ day: 'Thu', start: '08:00' });
      expect(firstFreeGroupSlot(booking([1], 'Sat'), 'Senior', [2], 2, 'R2')).toEqual({ day: 'Sat', start: '08:00' });
    });

    it('a general course (either side) skips it', () => {
      expect(firstFreeLectureSlot(booking([1]), 'Senior', [], 2, 'R2', 3)).toEqual({ day: 'Thu', start: '11:00' });
      expect(firstFreeLectureSlot(booking([]), 'Senior', [2], 2, 'R2', 3)).toEqual({ day: 'Thu', start: '11:00' });
    });

    it('another level, the same room or the same person still block as before', () => {
      expect(firstFreeLectureSlot(booking([1]), 'Junior', [1], 2, 'R2', 3)).toEqual({ day: 'Thu', start: '08:00' });
      expect(firstFreeLectureSlot(booking([1]), 'Senior', [2], 2, 'R1', 3)).toEqual({ day: 'Thu', start: '11:00' });
      expect(firstFreeLectureSlot(booking([1]), 'Senior', [2], 1, 'R2', 3)).toEqual({ day: 'Thu', start: '11:00' });
    });
  });

  it('writes the registration sentence for every state, with singular and plural days', () => {
    expect(registrationSentence({ status: 'Open', manualOverride: 'None', daysUntilChange: 8 })).toBe('Closes in 8 days');
    expect(registrationSentence({ status: 'Open', manualOverride: 'None', daysUntilChange: 1 })).toBe('Closes in 1 day');
    expect(registrationSentence({ status: 'Scheduled', manualOverride: 'None', daysUntilChange: 3 })).toBe('Opens in 3 days');
    expect(registrationSentence({ status: 'Scheduled', manualOverride: 'None', daysUntilChange: 1 })).toBe('Opens in 1 day');
    expect(registrationSentence({ status: 'Closed', manualOverride: 'None', daysUntilChange: null })).toBe('The registration window has ended');
    expect(registrationSentence({ status: 'Closed', manualOverride: 'ForcedClosed', daysUntilChange: null })).toBe('Closed manually by the college admin');
    expect(registrationSentence({ status: 'Open', manualOverride: 'ForcedOpen', daysUntilChange: null })).toBe('Reopened manually by the college admin');
  });

  it('links every Needs attention row to its page', () => {
    expect(ATTENTION_ROUTE).toEqual({
      ResultsAwaitingApproval: '/admin/college/results',
      ExamConflicts: '/admin/college/exams',
      RegistrationStatus: '/admin/college/registration-period',
      SchedulesUnpublished: '/admin/college/lecture-schedule',
    });
  });

  it('formats the GPA, the slot and the counts', () => {
    expect(gpaText(3.4)).toBe('3.40');
    expect(gpaText(null)).toBe('—');
    expect(lectureSlot('Sun', '09:00:00', '12:00:00')).toBe('Sun 09:00–12:00');
    expect(countText(1, 'student')).toBe('1 student');
    expect(countText(39, 'student')).toBe('39 students');
    expect(countText(0, 'course')).toBe('0 courses');
  });

  it('shows the API message of a refused write or a 403 load, otherwise the page sentence', () => {
    const disabled = { status: 403, code: 'permission_disabled', message: 'Turned off.' };
    expect(writeError(disabled, 'fallback')).toBe('Turned off.');
    expect(writeError({ status: 500, code: 'server_error', message: 'x' }, 'fallback')).toBe('fallback');
    expect(loadError({ status: 403, code: 'forbidden', message: 'College Admins only.' }, 'fallback')).toBe('College Admins only.');
    expect(loadError({ status: 500, code: 'server_error', message: 'x' }, 'fallback')).toBe('fallback');
    expect(loadError(new Error('x'), 'fallback')).toBe('fallback');
  });
});
