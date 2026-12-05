import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideEye, LucidePencil, LucidePlus, LucidePower, LucideSearch, LucideUsers } from '@lucide/angular';
import { CollegeDepartmentOption, CollegeInstructorRecord, CollegeInstructorRow, Created, academicRankLabel } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { AccountCreatedDialog } from '../shared/account-created-dialog';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeEyebrow } from '../college-context';
import { countText, loadError, writeError } from '../college-format';
import { InstructorFormDialog } from './instructor-form-dialog';

export const INSTRUCTORS_LOAD_ERROR = 'Cannot load the instructors. Try again in a moment.';
export const INSTRUCTOR_ACTION_ERROR = 'Could not change the instructor. Try again in a moment.';

export function instructorToggleText(row: Pick<CollegeInstructorRow, 'nameEn' | 'status'>): { title: string; body: string; label: string; danger: boolean } {
  const deactivate = row.status === 'Active';
  return {
    title: `${deactivate ? 'Deactivate' : 'Activate'} instructor?`,
    body: `${deactivate ? 'Deactivating' : 'Activating'} ${row.nameEn} ${deactivate ? 'blocks sign-in. Assigned courses keep their schedule until you reassign them.' : 'restores sign-in.'}`,
    label: deactivate ? 'Deactivate' : 'Activate',
    danger: deactivate,
  };
}

@Component({
  selector: 'app-college-instructors-page',
  imports: [PageHeading, PageHeadingAction, PersonCell, StatusPill, EmptyState, Confirm, Notice, InstructorFormDialog, AccountCreatedDialog, LucidePlus, LucideSearch, LucideEye, LucidePencil, LucidePower, LucideAlertTriangle],
  templateUrl: './college-instructors.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeInstructorsPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);

  protected readonly eyebrow = injectCollegeEyebrow();
  protected readonly usersIcon = LucideUsers;
  protected readonly items = signal<CollegeInstructorRow[] | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly departments = signal<CollegeDepartmentOption[]>([]);
  protected readonly search = signal('');
  protected readonly department = signal('');

  protected readonly form = signal<'add' | CollegeInstructorRecord | null>(null);
  protected readonly confirming = signal<CollegeInstructorRow | null>(null);
  protected readonly notice = signal('');
  protected readonly created = signal<Created<CollegeInstructorRecord> | null>(null);

  protected readonly rows = computed(() => (this.items() ?? []).map((row) => ({ ...row, rank: academicRankLabel(row.academicRank) })));
  protected readonly count = computed(() => countText(this.items()?.length ?? 0, 'instructor'));
  protected readonly confirmText = computed(() => {
    const row = this.confirming();
    return row ? instructorToggleText(row) : null;
  });
  protected readonly editRecord = computed(() => {
    const form = this.form();
    return form === 'add' ? null : form;
  });

  constructor() {
    this.load();
    this.service.departments().subscribe({ next: (list) => this.departments.set(list), error: () => undefined });
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.instructors({ search: this.search(), departmentID: this.department() ? Number(this.department()) : null }).subscribe({
      next: (data) => {
        this.items.set(data.items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, INSTRUCTORS_LOAD_ERROR));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.load();
  }

  protected onDepartment(event: Event): void {
    this.department.set((event.target as HTMLSelectElement).value);
    this.load();
  }

  protected view(row: CollegeInstructorRow): void {
    void this.router.navigateByUrl(`/admin/college/instructors/${row.staffID}`);
  }

  protected add(): void {
    this.form.set('add');
  }

  protected edit(row: CollegeInstructorRow): void {
    this.service.instructor(row.staffID).subscribe({
      next: (record) => this.form.set(record),
      error: (error: unknown) => this.notice.set(writeError(error, INSTRUCTORS_LOAD_ERROR)),
    });
  }

  protected onUpdated(): void {
    this.form.set(null);
    this.load();
  }

  protected onCreated(answer: Created<CollegeInstructorRecord>): void {
    this.form.set(null);
    this.created.set(answer);
    this.load();
  }

  protected doneCreated(): void {
    this.created.set(null);
  }

  protected confirmToggle(): void {
    const row = this.confirming();
    if (!row) return;
    this.confirming.set(null);
    this.service.setInstructorStatus(row.staffID, row.status === 'Active' ? 'Inactive' : 'Active').subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.notice.set(writeError(withPermissionSentence(error, 'college.manageInstructors'), INSTRUCTOR_ACTION_ERROR)),
    });
  }
}
