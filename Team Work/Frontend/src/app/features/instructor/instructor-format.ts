import { InstructorDashboard, InstructorExam, InstructorLecture } from '../../models';
import { MONTHS, isoDateParts, shortTime } from '../../shared/format/portal-format';

export function greetingName(nameEn: string): string {
  const words = nameEn.trim().split(/\s+/);
  if (words.length > 1 && words[0].endsWith('.')) return `${words[0]} ${words[1]}`;
  return words[0] ?? '';
}

export interface InstructorHeroButton {
  label: 'Now in class' | 'Next lecture' | 'No lectures today';
  title: string;
  detail: string;
}

export function heroButton(today: readonly InstructorLecture[]): InstructorHeroButton {
  const now = today.find((item) => item.isNow);
  const lecture = now ?? today[0];
  if (!lecture) return { label: 'No lectures today', title: 'Open attendance', detail: 'Record attendance' };
  return {
    label: now ? 'Now in class' : 'Next lecture',
    title: `${lecture.courseName} · ${lecture.courseCode}`,
    detail: `${shortTime(lecture.startTime)}–${shortTime(lecture.endTime)} · Room ${lecture.roomCode} · Take attendance`,
  };
}

export function examEyebrow(exams: readonly InstructorExam[]): string {
  return exams[0] ? `${exams[0].examType} period` : 'Exam schedule';
}

export function pulseRows(pulse: InstructorDashboard['pulse']): { count: number; label: string; className: string }[] {
  return [
    { count: pulse.lowAttendanceCount, label: 'Attendance below 80%', className: 'pulse-danger' },
    { count: pulse.lowGpaCount, label: 'Cumulative GPA below 2.50', className: 'pulse-warn' },
    { count: pulse.notRegisteredCount, label: 'Not registered this term', className: 'pulse-neutral' },
  ];
}

export function lectureCopy(item: InstructorLecture): string {
  return `${item.courseCode} · ${item.level} · ${item.studentCount} students · ${item.roomCode}`;
}

export function nextLectureCard(next: InstructorDashboard['metrics']['nextLecture']): { value: string; detail: string } {
  if (!next) return { value: '—', detail: 'No more lectures today' };
  return { value: shortTime(next.startTime), detail: `${next.courseName} · ${next.roomCode}` };
}

export function profileDate(isoDate: string): string {
  const { year, month, day } = isoDateParts(isoDate);
  return `${String(day).padStart(2, '0')} ${MONTHS[month - 1]} ${year}`;
}

export function lectureCount(count: number): string {
  return `${count} ${count === 1 ? 'lecture' : 'lectures'}`;
}
