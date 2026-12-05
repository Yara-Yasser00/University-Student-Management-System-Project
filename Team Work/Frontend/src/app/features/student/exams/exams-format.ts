import { ExamItem, ExamType } from '../../../models';

export function examsOfType(exams: readonly ExamItem[], type: ExamType): ExamItem[] {
  return exams
    .filter((exam) => exam.examType === type)
    .sort((a, b) => a.examDate.localeCompare(b.examDate) || a.startTime.localeCompare(b.startTime));
}

export function nextExam(sorted: readonly ExamItem[]): ExamItem | null {
  return sorted.find((exam) => !exam.completed) ?? sorted[0] ?? null;
}

export const UNASSIGNED_SEAT_TEXT = 'Seat numbers not assigned yet';

export function nextExamLabel(next: Pick<ExamItem, 'completed'>): 'Next examination' | 'First examination' {
  return next.completed ? 'First examination' : 'Next examination';
}

export function examMeta(exam: ExamItem): string {
  return `${exam.committeeName} · ${exam.seatNumber ? `Seat ${exam.seatNumber}` : UNASSIGNED_SEAT_TEXT}`;
}
