import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { CollegeDepartmentCreate, CollegeDepartmentOption, CollegeDepartmentRecord, CollegeDepartmentUpdate } from '../../../models';
import { Field } from '../../../shared/field/field';
import { Modal } from '../../../shared/modal/modal';
import { CollegeAdminService } from '../college-admin.service';
import { splitFieldErrors, writeError } from '../college-format';

export const DEPARTMENT_REQUIRED_MESSAGE = 'Enter the department name and code.';
export const DEPARTMENT_SAVE_ERROR = 'Could not save the department. Try again in a moment.';
export const DEPARTMENT_CODE_MAX = 4;

export type EditableDepartment = CollegeDepartmentOption & { headName: string | null };

export interface DepartmentFormValue {
  name: string;
  code: string;
  headStaffID: string;
}

export function departmentCreateBody(form: DepartmentFormValue): CollegeDepartmentCreate {
  return { code: form.code.trim().toUpperCase(), name: form.name.trim(), headStaffID: null };
}

export function departmentUpdateBody(form: DepartmentFormValue): CollegeDepartmentUpdate {
  return { name: form.name.trim(), headStaffID: form.headStaffID ? Number(form.headStaffID) : null };
}

@Component({
  selector: 'app-department-form-dialog',
  imports: [Modal, Field, LucideSave],
  templateUrl: './department-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class DepartmentFormDialog implements OnInit {
  private readonly service = inject(CollegeAdminService);

  readonly record = input<EditableDepartment | null>(null);
  readonly closed = output<void>();
  readonly saved = output<CollegeDepartmentRecord>();

  protected readonly codeMax = DEPARTMENT_CODE_MAX;
  protected readonly form = signal<DepartmentFormValue>({ name: '', code: '', headStaffID: '' });
  protected readonly heads = signal<{ staffID: number; nameEn: string }[]>([]);
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);
  protected readonly editing = computed(() => this.record() !== null);

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.form.set({ name: record.name, code: record.code, headStaffID: record.headStaffID === null ? '' : String(record.headStaffID) });
    const current = record.headStaffID !== null && record.headName ? [{ staffID: record.headStaffID, nameEn: record.headName }] : [];
    this.heads.set(current);
    this.service.instructorLookup().subscribe({
      next: (items) => {
        const mine = items.filter((item) => item.departmentID === record.departmentID).map(({ staffID, nameEn }) => ({ staffID, nameEn }));
        this.heads.set([...current.filter((head) => !mine.some((item) => item.staffID === head.staffID)), ...mine]);
      },
      error: () => undefined,
    });
  }

  protected set(key: keyof DepartmentFormValue, value: string): void {
    this.form.update((form) => ({ ...form, [key]: value }));
    if (this.fieldErrors()[key]) this.fieldErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    if (!form.name.trim() || !form.code.trim()) {
      this.error.set(DEPARTMENT_REQUIRED_MESSAGE);
      return;
    }
    this.error.set('');
    this.fieldErrors.set({});
    this.saving.set(true);
    const record = this.record();
    const fail = (error: unknown) => {
      this.saving.set(false);
      if (isApiError(error) && error.status === 400 && error.fieldErrors && Object.keys(error.fieldErrors).length) {
        const { fields, notice } = splitFieldErrors(error.fieldErrors, record ? ['name', 'code', 'headStaffID'] : ['name', 'code']);
        this.fieldErrors.set(fields);
        this.error.set(notice);
      } else {
        this.error.set(writeError(withPermissionSentence(error, 'college.manageDepartments'), DEPARTMENT_SAVE_ERROR));
      }
    };
    const done = (answer: CollegeDepartmentRecord) => {
      this.saving.set(false);
      this.saved.emit(answer);
    };
    if (record) this.service.updateDepartment(record.departmentID, departmentUpdateBody(form)).subscribe({ next: done, error: fail });
    else this.service.createDepartment(departmentCreateBody(form)).subscribe({ next: done, error: fail });
  }
}
