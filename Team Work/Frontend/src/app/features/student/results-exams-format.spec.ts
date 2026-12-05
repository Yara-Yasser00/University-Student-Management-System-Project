import { examMeta, examsOfType, nextExam } from './exams/exams-format';
import { gpaText, gradingRows, hoursText, termTitle } from './results/results-format';
import { GRADE_SCALE, exam, examsSample } from './results-exams.testing';
import { examDate, examDateBox, isoDateParts } from './student-format';

describe('results format', () => {
  it('D52 / F7: the 11 bylaw rows (U+2212 minus); builds the score ranges from minTotal, the top letter ending at 100, then the P / F row', () => {
    const rows = gradingRows(GRADE_SCALE);
    expect(rows.length).toBe(12);
    expect(rows.map((row) => row.range)).toEqual(['90–100', '85–89', '80–84', '75–79', '70–74', '65–69', '60–64', '56–59', '53–55', '50–52', '0–49', 'Pass / Fail']);
    expect(rows.map((row) => row.points)).toEqual(['4.00', '3.67', '3.33', '3.00', '2.67', '2.33', '2.00', '1.67', '1.33', '1.00', '0.00', 'Not calculated']);
    expect(rows[1].letter).toBe('A−');
    expect(rows[11]).toEqual({ letter: 'P / F', points: 'Not calculated', range: 'Pass / Fail' });
  });

  it('sorts a scale sent in any order', () => {
    expect(gradingRows([...GRADE_SCALE].reverse()).map((row) => row.letter)).toEqual(['A', 'A−', 'B+', 'B', 'B−', 'C+', 'C', 'C−', 'D+', 'D', 'F', 'P / F']);
  });

  it('formats the term title, GPA and hours as sent', () => {
    expect(termTitle({ termName: 'First', academicYear: '2025/2026' })).toBe('First Term 2025/2026');
    expect(gpaText(3.6)).toBe('3.60');
    expect(gpaText(3.546)).toBe('3.55');
    expect(gpaText(null)).toBe('—');
    expect(hoursText(0)).toBe('0');
    expect(hoursText(null)).toBe('—');
  });
});

describe('exam formats', () => {
  it('formats a yyyy-MM-dd date as the prototype, with no time-zone shift', () => {
    expect(examDate('2026-11-12')).toBe('Thu, 12 Nov 2026');
    expect(examDate('2026-10-08')).toBe('Thu, 08 Oct 2026');
    expect(examDate('2027-01-09')).toBe('Sat, 09 Jan 2027');
    expect(isoDateParts('2026-11-12')).toEqual({ year: 2026, month: 11, day: 12, weekday: 4 });
  });

  it('gives the same date whatever the local time zone (new Date would shift west of UTC)', () => {
    const offset = vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    expect(examDate('2026-11-12')).toBe('Thu, 12 Nov 2026');
    offset.mockRestore();
  });

  it('builds the date box from the date parts', () => {
    expect(examDateBox('2027-01-09')).toEqual({ month: 'JAN', day: '09', year: '2027' });
  });

  it('D55: sorts a tab by date then start time', () => {
    const list = examsOfType(examsSample().exams, 'Midterm');
    expect(list.map((item) => item.examDate)).toEqual(['2026-10-08', '2026-11-12', '2026-11-16']);
    const sameDay = examsOfType([exam({ examID: 1, startTime: '13:00:00' }), exam({ examID: 2, startTime: '09:00:00' })], 'Midterm');
    expect(sameDay.map((item) => item.examID)).toEqual([2, 1]);
    expect(examsOfType(examsSample().exams, 'Final').map((item) => item.courseCode)).toEqual(['IS 301', 'CS 315', 'AI 220']);
  });

  it('D55: the next exam is the first not completed, the first when all are completed, null when empty', () => {
    const midterm = examsOfType(examsSample().exams, 'Midterm');
    expect(nextExam(midterm)?.courseCode).toBe('IS 301');
    const allDone = midterm.map((item) => ({ ...item, completed: true }));
    expect(nextExam(allDone)?.courseCode).toBe('IS 320');
    expect(nextExam([])).toBeNull();
  });

  it('D56: the card meta line with and without a seat', () => {
    expect(examMeta(exam({}))).toBe('Committee A · Seat B-24');
    expect(examMeta(exam({ seatNumber: null, committeeName: 'Committee B' }))).toBe('Committee B · Seat numbers not assigned yet');
  });
});
