import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import {
  AcademicRank,
  CollegeDepartmentOption,
  CollegeInstructorCreate,
  CollegeInstructorRecord,
  CollegeInstructorUpdate,
  Created,
  INSTRUCTOR_FORM_RANKS,
  academicRankLabel,
} from '../../../models';
import { Field } from '../../../shared/field/field';
import { Modal } from '../../../shared/modal/modal';
import { CollegeAdminService } from '../college-admin.service';
import { NAME_TITLE_MESSAGE, splitFieldErrors, startsWithTitle, writeError } from '../college-format';
import { ContactRule, ruleErrors } from '../../../shared/format/contact-rules';

const PLACED_KEYS: readonly string[] = ['nameEn', 'nameAr', 'nationalID', 'mobile', 'departmentID', 'academicRank', 'specialization'];

export const INSTRUCTOR_REQUIRED_MESSAGE = 'Enter the instructor name and university email.';
export const INSTRUCTOR_SAVE_ERROR = 'Could not save the instructor. Try again in a moment.';

export interface InstructorFormValue {
  nameEn: string;
  nameAr: string;
  nationalID: string;
  mobile: string;
  departmentID: string;
  academicRank: AcademicRank;
  specialization: string;
}
type Key = keyof InstructorFormValue;

export function instructorUpdateBody(form: InstructorFormValue): CollegeInstructorUpdate {
  return {
    nameEn: form.nameEn.trim(),
    nameAr: form.nameAr.trim(),
    mobile: form.mobile.trim(),
    departmentID: form.departmentID ? Number(form.departmentID) : null,
    academicRank: form.academicRank,
    specialization: form.specialization.trim() || null,
  };
}

export function instructorCreateBody(form: InstructorFormValue): CollegeInstructorCreate {
  return { ...instructorUpdateBody(form), nationalID: form.nationalID.trim() };
}

@Component({
  selector: 'app-instructor-form-dialog',
  imports: [Modal, Field, LucideSave, LucideLockKeyhole],
  templateUrl: './instructor-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class InstructorFormDialog implements OnInit {
  private readonly service = inject(CollegeAdminService);

  readonly record = input<CollegeInstructorRecord | null>(null);
  readonly departments = input.required<readonly CollegeDepartmentOption[]>();
  readonly closed = output<void>();
  readonly updated = output<CollegeInstructorRecord>();
  readonly created = output<Created<CollegeInstructorRecord>>();

  protected readonly ranks = INSTRUCTOR_FORM_RANKS.map((rank) => ({ value: rank, label: academicRankLabel(rank) }));
  protected readonly form = signal<InstructorFormValue>({ nameEn: '', nameAr: '', nationalID: '', mobile: '', departmentID: '', academicRank: 'Lecturer', specialization: '' });
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);
  protected readonly editing = computed(() => this.record() !== null);

  ngOnInit(): void {
    const record = this.record();
    const first = this.departments()[0];
    this.form.set(
      record
        ? { nameEn: record.nameEn, nameAr: record.nameAr, nationalID: '', mobile: record.mobile, departmentID: String(record.departmentID), academicRank: record.academicRank, specialization: record.specialization ?? '' }
        : { nameEn: '', nameAr: '', nationalID: '', mobile: '', departmentID: first ? String(first.departmentID) : '', academicRank: 'Lecturer', specialization: '' },
    );
  }

  protected set(key: Key, value: string): void {
    this.form.update((form) => ({ ...form, [key]: value }));
    if (this.fieldErrors()[key]) this.fieldErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    if (!form.nameEn.trim()) {
      this.error.set(INSTRUCTOR_REQUIRED_MESSAGE);
      return;
    }
    const errors: Partial<Record<string, string>> = ruleErrors({ nameEn: form.nameEn, nameAr: form.nameAr }, { nameEn: ContactRule.NameEn, nameAr: ContactRule.NameAr });
    if (!this.editing() && startsWithTitle(form.nameEn)) errors['nameEn'] = NAME_TITLE_MESSAGE;
    if (Object.keys(errors).length) {
      this.error.set('');
      this.fieldErrors.set(errors);
      return;
    }
    this.error.set('');
    this.fieldErrors.set({});
    this.saving.set(true);
    const record = this.record();
    const fail = (error: unknown) => {
      this.saving.set(false);
      if (isApiError(error) && error.fieldErrors && Object.keys(error.fieldErrors).length && (error.status === 400 || error.status === 409)) {
        const { fields, notice } = splitFieldErrors(error.fieldErrors, PLACED_KEYS);
        this.fieldErrors.set(fields);
        this.error.set(notice);
      } else {
        this.error.set(writeError(withPermissionSentence(error, 'college.manageInstructors'), INSTRUCTOR_SAVE_ERROR));
      }
    };
    if (record) {
      this.service.updateInstructor(record.staffID, instructorUpdateBody(form)).subscribe({ next: (answer) => { this.saving.set(false); this.updated.emit(answer); }, error: fail });
    } else {
      this.service.createInstructor(instructorCreateBody(form)).subscribe({ next: (answer) => { this.saving.set(false); this.created.emit(answer); }, error: fail });
    }
  }
}
