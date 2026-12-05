import { academicRankLabel } from '../../models';
import { instructorInitials } from '../../layout/display-name';
import { withoutTitle } from '../../shared/format/portal-format';
import { examEyebrow, greetingName, heroButton, lectureCopy, lectureCount, nextLectureCard, profileDate, pulseRows } from './instructor-format';
import { dashboardSample, lecture } from './instructor.testing';

describe('instructor format', () => {
  it('D66: the greeting name is the title plus the first name; initials skip the title', () => {
    expect(greetingName('Dr. Amr Nassar')).toBe('Dr. Amr');
    expect(greetingName('Amr Nassar')).toBe('Amr');
    expect(greetingName('Dr.')).toBe('Dr.');
    expect(instructorInitials('Dr. Amr Nassar')).toBe('AN');
    expect(instructorInitials('Amr Nassar')).toBe('AN');
  });

  it('D72: the Today pill reads 0 lectures, 1 lecture, 2 lectures', () => {
    expect(lectureCount(0)).toBe('0 lectures');
    expect(lectureCount(1)).toBe('1 lecture');
    expect(lectureCount(2)).toBe('2 lectures');
  });

  it('D71: the name without the title (Dr., Prof.)', () => {
    expect(withoutTitle('Dr. Amr Nassar')).toBe('Amr Nassar');
    expect(withoutTitle('Prof. Tarek Youssef')).toBe('Tarek Youssef');
    expect(withoutTitle('Mariam Khaled Hassan')).toBe('Mariam Khaled Hassan');
    expect(instructorInitials('Dr. Tarek Youssef')).toBe('TY');
  });

  it('D67: "Now in class" for the lecture in progress', () => {
    const button = heroButton([lecture({ startTime: '08:00:00', endTime: '09:00:00', courseCode: 'A 1', courseName: 'First' }), lecture({ isNow: true })]);
    expect(button).toEqual({ label: 'Now in class', title: 'Operating Systems · CS 315', detail: '09:00–12:00 · Room CS-118 · Take attendance' });
  });

  it('D67: "Next lecture" for the first lecture when none is in progress', () => {
    expect(heroButton([lecture(), lecture({ courseCode: 'IS 215' })])).toMatchObject({ label: 'Next lecture', title: 'Operating Systems · CS 315' });
  });

  it('D67: "No lectures today" with the action "Open attendance"', () => {
    expect(heroButton([])).toEqual({ label: 'No lectures today', title: 'Open attendance', detail: 'Record attendance' });
  });

  it('D68: the exam eyebrow from the nearest exam, or "Exam schedule"', () => {
    expect(examEyebrow(dashboardSample().upcomingExams)).toBe('Midterm period');
    expect(examEyebrow([{ ...dashboardSample().upcomingExams[0], examType: 'Final' }])).toBe('Final period');
    expect(examEyebrow([])).toBe('Exam schedule');
  });

  it('builds the three pulse rows in the prototype order and colours', () => {
    expect(pulseRows({ lowAttendanceCount: 7, lowGpaCount: 0, notRegisteredCount: 2 })).toEqual([
      { count: 7, label: 'Attendance below 80%', className: 'pulse-danger' },
      { count: 0, label: 'Cumulative GPA below 2.50', className: 'pulse-warn' },
      { count: 2, label: 'Not registered this term', className: 'pulse-neutral' },
    ]);
  });

  it('formats the lecture copy, the next lecture card, the profile date and the rank', () => {
    expect(lectureCopy(lecture())).toBe('CS 315 · Junior · 16 students · CS-118');
    expect(nextLectureCard({ startTime: '12:00:00', courseName: 'File Organization', roomCode: 'CS-112' })).toEqual({ value: '12:00', detail: 'File Organization · CS-112' });
    expect(nextLectureCard(null)).toEqual({ value: '—', detail: 'No more lectures today' });
    expect(profileDate('1979-03-03')).toBe('03 March 1979');
    expect(academicRankLabel('AssociateProfessor')).toBe('Associate Professor');
  });
});
