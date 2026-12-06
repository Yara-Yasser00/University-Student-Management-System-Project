import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { CollegeExam, CollegeExamCreate, CollegeExamUpdate, ExamType, OfferingLookup, RoomLookup } from '../../../models';
import { Field } from '../../../shared/field/field';
import { shortTime } from '../../../shared/format/portal-format';
import { Modal } from '../../../shared/modal/modal';
import { CollegeAdminService } from '../college-admin.service';
import { EXAM_DURATIONS, SCHEDULE_START_TIMES, durationText, examDuration, plusHours, splitFieldErrors, writeError } from '../college-format';

export const EXAM_REQUIRED_MESSAGE = 'Choose a course and a date, and enter the committee name.';
export const EXAM_SAVE_ERROR = 'Could not save the exam. Try again in a moment.';
export const NO_COURSE_LEFT = (type: ExamType) => `Every course already has a ${type} exam.`;

const PLACED = ['offeringID', 'examDate', 'startTime', 'endTime', 'roomCode', 'committeeName', 'headStaffID'];

export interface ExamFormValue {
  offeringID: string;
  examDate: string;
  start: string;
  hours: number;
  roomCode: string;
  committeeName: string;
  headStaffID: string;
}

export function examUpdateBody(form: ExamFormValue): CollegeExamUpdate {
  return {
    examDate: form.examDate,
    startTime: `${form.start}:00`,
    endTime: `${plusHours(form.start, form.hours)}:00`,
    roomCode: form.roomCode,
    committeeName: form.committeeName.trim(),
    headStaffID: Number(form.headStaffID),
  };
}

export function examCreateBody(form: ExamFormValue, type: ExamType): CollegeExamCreate {
  return { offeringID: Number(form.offeringID), examType: type, ...examUpdateBody(form) };
}

@Component({
  selector: 'app-exam-form-dialog',
  imports: [Modal, Field, LucideSave],
  templateUrl: './exam-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class ExamFormDialog implements OnInit {
  private readonly service = inject(CollegeAdminService);

  readonly type = input.required<ExamType>();
  readonly exam = input<CollegeExam | null>(null);
  readonly shownCount = input(0);
  readonly closed = output<void>();
  readonly saved = output<CollegeExam>();

  protected readonly starts = SCHEDULE_START_TIMES;
  protected readonly durations = EXAM_DURATIONS;
  protected readonly durationText = durationText;
  protected readonly form = signal<ExamFormValue>({ offeringID: '', examDate: '', start: '09:00', hours: 2, roomCode: '', committeeName: '', headStaffID: '' });
  protected readonly offerings = signal<OfferingLookup[]>([]);
  protected readonly rooms = signal<RoomLookup[]>([]);
  protected readonly heads = signal<{ staffID: number; nameEn: string }[]>([]);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);
  protected readonly editing = computed(() => this.exam() !== null);
  protected readonly title = computed(() => {
    const exam = this.exam();
    return exam ? `Edit ${exam.courseCode} ${this.type().toLowerCase()}` : `Add ${this.type().toLowerCase()} exam`;
  });
  protected readonly noCourseText = computed(() => NO_COURSE_LEFT(this.type()));

  ngOnInit(): void {
    const exam = this.exam();
    const type = this.type();
    if (exam) {
      this.form.set({
        offeringID: String(exam.offeringID),
        examDate: exam.examDate,
        start: shortTime(exam.startTime),
        hours: examDuration(exam.startTime, exam.endTime),
        roomCode: exam.roomCode,
        committeeName: exam.committeeName,
        headStaffID: String(exam.headStaffID),
      });
      this.offerings.set([{ offeringID: exam.offeringID, courseCode: exam.courseCode, courseName: exam.courseName, level: exam.level }]);
      this.heads.set([{ staffID: exam.headStaffID, nameEn: exam.headName }]);
      this.rooms.set([{ roomCode: exam.roomCode, building: '', type: 'Classroom', capacity: exam.roomCapacity, collegeCode: null }]);
    }
    forkJoin({
      offerings: this.service.offeringLookup(),
      exams: this.service.exams(type),
      rooms: this.service.rooms(),
      instructors: this.service.instructorLookup(),
    }).subscribe({
      next: ({ offerings, exams, rooms, instructors }) => {
        this.rooms.set(this.keep(rooms, exam ? { roomCode: exam.roomCode, building: '', type: 'Classroom', capacity: exam.roomCapacity, collegeCode: null } : null, (room) => room.roomCode));
        const heads = instructors.map(({ staffID, nameEn }) => ({ staffID, nameEn }));
        this.heads.set(this.keep(heads, exam ? { staffID: exam.headStaffID, nameEn: exam.headName } : null, (head) => String(head.staffID)));
        if (!exam) {
          const taken = new Set(exams.exams.map((item) => item.offeringID));
          const free = offerings.filter((item) => !taken.has(item.offeringID));
          this.offerings.set(free);
          const hall = rooms.find((room) => room.roomCode === 'Main Hall 1') ?? rooms[0];
          this.form.set({
            offeringID: free[0] ? String(free[0].offeringID) : '',
            examDate: type === 'Midterm' ? '2026-11-24' : '2027-01-18',
            start: '09:00',
            hours: type === 'Midterm' ? 2 : 3,
            roomCode: hall?.roomCode ?? '',
            committeeName: `Committee ${String.fromCharCode(65 + this.shownCount())}`,
            headStaffID: heads[0] ? String(heads[0].staffID) : '',
          });
        }
        this.loaded.set(true);
      },
      error: (error: unknown) => {
        this.loaded.set(true);
        this.error.set(writeError(withPermissionSentence(error, 'college.exams'), EXAM_SAVE_ERROR));
      },
    });
  }

  private keep<T>(list: T[], current: T | null, key: (item: T) => string): T[] {
    return current && !list.some((item) => key(item) === key(current)) ? [current, ...list] : list;
  }

  protected set(key: keyof ExamFormValue, value: string): void {
    this.form.update((form) => ({ ...form, [key]: key === 'hours' ? Number(value) : value }));
    const errorKey = key === 'hours' ? 'endTime' : key === 'start' ? 'startTime' : key;
    if (this.fieldErrors()[errorKey]) this.fieldErrors.update((errors) => ({ ...errors, [errorKey]: undefined }));
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    if (!form.offeringID || !form.examDate || !form.committeeName.trim()) {
      this.error.set(EXAM_REQUIRED_MESSAGE);
      return;
    }
    this.error.set('');
    this.fieldErrors.set({});
    this.saving.set(true);
    const exam = this.exam();
    const request = exam ? this.service.updateExam(exam.examID, examUpdateBody(form)) : this.service.createExam(examCreateBody(form, this.type()));
    request.subscribe({
      next: (answer) => {
        this.saving.set(false);
        this.saved.emit(answer);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (isApiError(error) && (error.status === 400 || error.status === 409) && error.fieldErrors && Object.keys(error.fieldErrors).length) {
          const { fields, notice } = splitFieldErrors(error.fieldErrors, PLACED);
          this.fieldErrors.set(fields);
          this.error.set(notice);
        } else {
          this.error.set(writeError(withPermissionSentence(error, 'college.exams'), EXAM_SAVE_ERROR));
        }
      },
    });
  }
}
