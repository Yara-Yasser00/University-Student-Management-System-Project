import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { CollegeAdminCreate, CollegeAdminRecord, CollegeAdminUpdate, Created, UniversityCollegeRow } from '../../../models';
import { Field } from '../../../shared/field/field';
import { Modal } from '../../../shared/modal/modal';
import { NAME_TITLE_MESSAGE, splitFieldErrors, startsWithTitle, writeError } from '../../college-admin/college-format';
import { adminEmailHint } from '../university-format';
import { UniversityAdminService } from '../university-admin.service';

const PLACED_KEYS: readonly string[] = ['nameEn', 'nameAr', 'nationalID', 'mobile', 'collegeCode'];

export const ADMIN_SAVE_ERROR = 'Could not save the College Admin. Try again in a moment.';

export interface AdminFormValue {
  nameEn: string;
  nameAr: string;
  nationalID: string;
  mobile: string;
  collegeCode: string;
}
type Key = keyof AdminFormValue;

export function adminUpdateBody(form: AdminFormValue): CollegeAdminUpdate {
  return { nameEn: form.nameEn.trim(), nameAr: form.nameAr.trim(), mobile: form.mobile.trim(), collegeCode: form.collegeCode };
}

export function adminCreateBody(form: AdminFormValue): CollegeAdminCreate {
  return { nameEn: form.nameEn.trim(), nameAr: form.nameAr.trim(), nationalID: form.nationalID.trim(), mobile: form.mobile.trim(), collegeCode: form.collegeCode };
}

@Component({
  selector: 'app-admin-form-dialog',
  imports: [Modal, Field, LucideSave, LucideLockKeyhole],
  templateUrl: './admin-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class AdminFormDialog implements OnInit {
  private readonly service = inject(UniversityAdminService);

  readonly record = input<CollegeAdminRecord | null>(null);
  readonly closed = output<void>();
  readonly updated = output<CollegeAdminRecord>();
  readonly created = output<Created<CollegeAdminRecord>>();

  protected readonly form = signal<AdminFormValue>({ nameEn: '', nameAr: '', nationalID: '', mobile: '', collegeCode: '' });
  protected readonly colleges = signal<UniversityCollegeRow[]>([]);
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);
  protected readonly editing = computed(() => this.record() !== null);
  protected readonly emailHint = computed(() => adminEmailHint(this.form().nameEn));
  protected readonly options = computed(() => {
    const own = this.record()?.college.collegeCode;
    return this.colleges().map((college) => ({
      code: college.collegeCode,
      label: college.adminName && college.collegeCode !== own ? `${college.nameEn} · has ${college.adminName}` : college.nameEn,
    }));
  });

  ngOnInit(): void {
    const record = this.record();
    this.form.set(
      record
        ? { nameEn: record.nameEn, nameAr: record.nameAr, nationalID: '', mobile: record.mobile, collegeCode: record.college.collegeCode }
        : { nameEn: '', nameAr: '', nationalID: '', mobile: '', collegeCode: '' },
    );
    this.service.colleges().subscribe({
      next: (page) => {
        const items = page.items.filter((row) => !this.service.isSample(row));
        this.colleges.set(items);
        if (!this.form().collegeCode && items.length) this.form.update((form) => ({ ...form, collegeCode: items[0].collegeCode }));
      },
      error: () => undefined,
    });
  }

  protected set(key: Key, value: string): void {
    this.form.update((form) => ({ ...form, [key]: value }));
    if (this.fieldErrors()[key]) this.fieldErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    if (!this.editing() && startsWithTitle(form.nameEn)) {
      this.error.set('');
      this.fieldErrors.set({ nameEn: NAME_TITLE_MESSAGE });
      return;
    }
    this.error.set('');
    this.fieldErrors.set({});
    this.saving.set(true);
    const record = this.record();
    const fail = (error: unknown) => {
      this.saving.set(false);
      if (isApiError(error) && (error.status === 400 || error.status === 409) && error.fieldErrors && Object.keys(error.fieldErrors).length) {
        const { fields, notice } = splitFieldErrors(error.fieldErrors, PLACED_KEYS);
        this.fieldErrors.set(fields);
        this.error.set(notice);
      } else if (isApiError(error) && error.code === 'college_has_admin') {
        this.fieldErrors.set({ collegeCode: error.message });
      } else {
        this.error.set(writeError(error, ADMIN_SAVE_ERROR));
      }
    };
    if (record) {
      this.service.updateAdmin(record.adminID, adminUpdateBody(form)).subscribe({ next: (answer) => { this.saving.set(false); this.updated.emit(answer); }, error: fail });
    } else {
      this.service.createAdmin(adminCreateBody(form)).subscribe({ next: (answer) => { this.saving.set(false); this.created.emit(answer); }, error: fail });
    }
  }
}
