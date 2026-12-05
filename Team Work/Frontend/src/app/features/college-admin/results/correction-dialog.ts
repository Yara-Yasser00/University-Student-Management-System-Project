import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { CollegeResultDetail, CollegeResultStudent, GRADE_KEYS, GradeComponent, GradeKey, GradeLimits, usedGradeKeys } from '../../../models';
import { Field } from '../../../shared/field/field';
import { Modal } from '../../../shared/modal/modal';
import { GRADE_LABELS } from '../../instructor/grades/gradebook-format';
import { CollegeAdminService } from '../college-admin.service';
import { writeError } from '../college-format';

export const NO_MARK_CHANGED = 'No mark was changed.';
export const CORRECTION_SAVE_ERROR = 'Could not save the correction. Try again in a moment.';
export const CORRECTION_PLACEHOLDER = 'Required. Example: Midterm re-marked after student appeal.';

const COMPONENT_OF: Record<GradeKey, GradeComponent> = { attendance: 'Attendance', practical: 'Practical', midterm: 'Midterm', oral: 'Oral', final: 'Final' };
const KEY_OF: Record<GradeComponent, GradeKey> = { Attendance: 'attendance', Practical: 'practical', Midterm: 'midterm', Oral: 'oral', Final: 'final' };

export function correctionBoxes(limits: GradeLimits, deprived: boolean): { key: GradeKey; max: number; locked: boolean }[] {
  return usedGradeKeys(limits).map((key) => ({ key, max: limits[key], locked: deprived && key === 'final' }));
}

export function correctionChanges(student: CollegeResultStudent, boxes: Record<GradeKey, string>, limits?: GradeLimits): { component: GradeComponent; newMark: number }[] {
  const keys = limits ? correctionBoxes(limits, student.deprived).filter((box) => !box.locked).map((box) => box.key) : GRADE_KEYS;
  return keys.flatMap((key) => {
    const text = boxes[key].trim();
    if (text === '') return [];
    const mark = Number(text);
    return mark === student.marks[key] ? [] : [{ component: COMPONENT_OF[key], newMark: mark }];
  });
}

@Component({
  selector: 'app-correction-dialog',
  imports: [Modal, Field, LucideSave],
  templateUrl: './correction-dialog.html',
  styles: ':host { display: contents; }',
})
export class CorrectionDialog implements OnInit {
  private readonly service = inject(CollegeAdminService);

  readonly detail = input.required<CollegeResultDetail>();
  readonly student = input.required<CollegeResultStudent>();
  readonly closed = output<void>();
  readonly corrected = output<CollegeResultDetail>();
  readonly statusChanged = output<string>();

  protected readonly labels = GRADE_LABELS;
  protected readonly placeholder = CORRECTION_PLACEHOLDER;
  protected readonly boxes = signal<Record<GradeKey, string>>({ attendance: '', practical: '', midterm: '', oral: '', final: '' });
  protected readonly reason = signal('');
  protected readonly error = signal('');
  protected readonly reasonError = signal('');
  protected readonly saving = signal(false);
  protected readonly boxErrors = signal<Partial<Record<GradeKey, string>>>({});
  protected readonly visibleBoxes = computed(() => correctionBoxes(this.detail().limits, this.student().deprived));

  ngOnInit(): void {
    const marks = this.student().marks;
    this.boxes.set(Object.fromEntries(GRADE_KEYS.map((key) => [key, marks[key] === null ? '' : String(marks[key])])) as Record<GradeKey, string>);
  }

  protected setMark(key: GradeKey, value: string): void {
    this.boxes.update((boxes) => ({ ...boxes, [key]: value }));
    this.error.set('');
    this.boxErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected setReason(value: string): void {
    this.reason.set(value);
    this.reasonError.set('');
  }

  protected save(): void {
    if (this.saving()) return;
    const changes = correctionChanges(this.student(), this.boxes(), this.detail().limits);
    if (!changes.length) {
      this.error.set(NO_MARK_CHANGED);
      return;
    }
    this.error.set('');
    if (!this.reason().trim()) {
      this.reasonError.set(CORRECTION_PLACEHOLDER);
      return;
    }
    this.reasonError.set('');
    this.boxErrors.set({});
    this.saving.set(true);
    this.service.correctMarks(this.detail().course.offeringID, { enrollmentID: this.student().enrollmentID, reason: this.reason().trim(), changes }).subscribe({
      next: (answer) => {
        this.saving.set(false);
        this.corrected.emit(answer);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        if (isApiError(error) && error.status === 409) {
          this.statusChanged.emit(writeError(error, CORRECTION_SAVE_ERROR));
          return;
        }
        const fieldErrors = isApiError(error) && error.status === 400 ? (error.fieldErrors ?? {}) : {};
        const reason = fieldErrors['reason'];
        const placed: Partial<Record<GradeKey, string>> = {};
        const others: string[] = [];
        for (const [field, text] of Object.entries(fieldErrors)) {
          if (field === 'reason') continue;
          const match = /^changes\[(\d+)\]\.newMark$/.exec(field);
          const change = match ? changes[Number(match[1])] : undefined;
          const key = change ? KEY_OF[change.component] : undefined;
          if (key && this.visibleBoxes().some((box) => box.key === key)) placed[key] = text;
          else others.push(text);
        }
        this.boxErrors.set(placed);
        if (reason) this.reasonError.set(reason);
        if (others.length) this.error.set(others.join(' '));
        if (!reason && !others.length && !Object.keys(placed).length) this.error.set(writeError(withPermissionSentence(error, 'college.correctGrades'), CORRECTION_SAVE_ERROR));
      },
    });
  }
}
