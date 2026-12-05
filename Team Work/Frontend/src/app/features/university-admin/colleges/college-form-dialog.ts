import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { CollegeAdminRow, DeanLookup, UniversityCollegeCreate, UniversityCollegeRecord, UniversityCollegeUpdate } from '../../../models';
import { Field } from '../../../shared/field/field';
import { Modal } from '../../../shared/modal/modal';
import { splitFieldErrors, writeError } from '../../college-admin/college-format';
import { UniversityAdminService } from '../university-admin.service';

const PLACED_KEYS: readonly string[] = ['nameEn', 'nameAr', 'collegeCode', 'establishedYear', 'deanStaffID', 'adminID'];

export const COLLEGE_REQUIRED_MESSAGE = 'English name, Arabic name and code are required.';
export const COLLEGE_EDIT_REQUIRED_MESSAGE = 'English name and Arabic name are required.';
export const COLLEGE_SAVE_ERROR = 'Could not save the college. Try again in a moment.';

export interface CollegeFormValue {
  nameEn: string;
  nameAr: string;
  collegeCode: string;
  establishedYear: string;
  deanStaffID: string;
  adminID: string;
}
type Key = keyof CollegeFormValue;

const idOrNull = (value: string) => (value ? Number(value) : null);
const yearOrNull = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value.trim()) : null);

export function collegeCreateBody(form: CollegeFormValue): UniversityCollegeCreate {
  return { collegeCode: form.collegeCode.trim().toUpperCase(), nameEn: form.nameEn.trim(), nameAr: form.nameAr.trim(), establishedYear: yearOrNull(form.establishedYear), adminID: idOrNull(form.adminID) };
}

function deanValue(deanStaffID: number | null): string {
  return deanStaffID === null ? '' : String(deanStaffID);
}

export function collegeUpdateBody(form: CollegeFormValue): UniversityCollegeUpdate {
  return { nameEn: form.nameEn.trim(), nameAr: form.nameAr.trim(), establishedYear: yearOrNull(form.establishedYear), deanStaffID: idOrNull(form.deanStaffID), adminID: idOrNull(form.adminID) };
}

@Component({
  selector: 'app-college-form-dialog',
  imports: [Modal, Field, LucideSave, LucideLockKeyhole],
  templateUrl: './college-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class CollegeFormDialog implements OnInit {
  private readonly service = inject(UniversityAdminService);

  readonly record = input<UniversityCollegeRecord | null>(null);
  readonly closed = output<void>();
  readonly saved = output<UniversityCollegeRecord>();

  protected readonly form = signal<CollegeFormValue>({ nameEn: '', nameAr: '', collegeCode: '', establishedYear: '', deanStaffID: '', adminID: '' });
  protected readonly admins = signal<CollegeAdminRow[]>([]);
  protected readonly instructors = signal<DeanLookup[]>([]);
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);
  protected readonly editing = computed(() => this.record() !== null);

  ngOnInit(): void {
    const record = this.record();
    this.form.set(
      record
        ? { nameEn: record.nameEn, nameAr: record.nameAr, collegeCode: record.collegeCode, establishedYear: String(record.establishedYear), deanStaffID: deanValue(record.deanStaffID), adminID: record.admin ? String(record.admin.adminID) : '' }
        : { nameEn: '', nameAr: '', collegeCode: '', establishedYear: String(new Date().getFullYear()), deanStaffID: '', adminID: '' },
    );
    this.service.admins({ status: 'Active' }).subscribe({ next: (page) => this.admins.set(page.items.filter((row) => !this.service.isSample(row))), error: () => undefined });
    if (record) {
      this.service.collegeInstructors(record.collegeCode).subscribe({
        next: (list) => {
          this.instructors.set(list);
          this.form.update((form) => ({ ...form, deanStaffID: deanValue(record.deanStaffID) }));
        },
        error: () => undefined,
      });
    }
  }

  protected set(key: Key, value: string): void {
    this.form.update((form) => ({ ...form, [key]: key === 'collegeCode' ? value.toUpperCase() : value }));
    if (this.fieldErrors()[key]) this.fieldErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    const own: Record<string, string> = {};
    const required = this.editing() ? COLLEGE_EDIT_REQUIRED_MESSAGE : COLLEGE_REQUIRED_MESSAGE;
    if (!form.nameEn.trim()) own['nameEn'] = required;
    if (!form.nameAr.trim()) own['nameAr'] = required;
    if (!this.editing() && !form.collegeCode.trim()) own['collegeCode'] = required;
    this.error.set('');
    this.fieldErrors.set(own);
    if (Object.keys(own).length) return;
    this.saving.set(true);
    const record = this.record();
    const fail = (error: unknown) => {
      this.saving.set(false);
      if (isApiError(error) && error.fieldErrors && Object.keys(error.fieldErrors).length && (error.status === 400 || error.status === 409)) {
        const { fields, notice } = splitFieldErrors(error.fieldErrors, PLACED_KEYS);
        this.fieldErrors.set(fields);
        this.error.set(notice);
      } else {
        this.error.set(writeError(error, COLLEGE_SAVE_ERROR));
      }
    };
    const done = (answer: UniversityCollegeRecord) => {
      this.saving.set(false);
      this.saved.emit(answer);
    };
    if (record) this.service.updateCollege(record.collegeCode, collegeUpdateBody(form)).subscribe({ next: done, error: fail });
    else this.service.createCollege(collegeCreateBody(form)).subscribe({ next: done, error: fail });
  }
}
