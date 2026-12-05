import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideBuilding2, LucideEye, LucidePencil, LucidePlus, LucidePower, LucideSearch } from '@lucide/angular';
import { CollegeDepartmentRow } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { EMPTY_VALUE } from '../../../shared/format/portal-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeEyebrow } from '../college-context';
import { countText, loadError, writeError } from '../college-format';
import { DepartmentFormDialog, EditableDepartment } from './department-form-dialog';

export const DEPARTMENTS_LOAD_ERROR = 'Cannot load the departments. Try again in a moment.';
export const DEPARTMENT_ACTION_ERROR = 'Could not change the department. Try again in a moment.';

export function departmentToggleText(row: Pick<CollegeDepartmentRow, 'name' | 'status'>): { title: string; body: string; label: string; danger: boolean } {
  const deactivate = row.status === 'Active';
  return {
    title: `${deactivate ? 'Deactivate' : 'Activate'} department?`,
    body: `${deactivate ? 'Deactivating' : 'Activating'} ${row.name} ${deactivate ? 'hides it from new course offerings and student assignments.' : 'makes it available again.'}`,
    label: deactivate ? 'Deactivate' : 'Activate',
    danger: deactivate,
  };
}

@Component({
  selector: 'app-college-departments-page',
  imports: [PageHeading, PageHeadingAction, PersonCell, StatusPill, EmptyState, Confirm, Notice, DepartmentFormDialog, LucidePlus, LucideSearch, LucideEye, LucidePencil, LucidePower, LucideAlertTriangle],
  templateUrl: './college-departments.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeDepartmentsPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);

  protected readonly eyebrow = injectCollegeEyebrow();
  protected readonly buildingIcon = LucideBuilding2;
  protected readonly items = signal<CollegeDepartmentRow[] | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly form = signal<'add' | EditableDepartment | null>(null);
  protected readonly confirming = signal<CollegeDepartmentRow | null>(null);
  protected readonly notice = signal('');

  protected readonly rows = computed(() => (this.items() ?? []).map((row) => ({ ...row, head: row.headName ?? EMPTY_VALUE })));
  protected readonly count = computed(() => countText(this.items()?.length ?? 0, 'department'));
  protected readonly confirmText = computed(() => {
    const row = this.confirming();
    return row ? departmentToggleText(row) : null;
  });
  protected readonly editRecord = computed(() => {
    const form = this.form();
    return form === 'add' ? null : form;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.departmentList(this.search()).subscribe({
      next: (data) => {
        this.items.set(data.items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, DEPARTMENTS_LOAD_ERROR));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.load();
  }

  protected view(row: CollegeDepartmentRow): void {
    void this.router.navigateByUrl(`/admin/college/departments/${row.departmentID}`);
  }

  protected onSaved(): void {
    this.form.set(null);
    this.load();
  }

  protected confirmToggle(): void {
    const row = this.confirming();
    if (!row) return;
    this.confirming.set(null);
    this.service.setDepartmentStatus(row.departmentID, row.status === 'Active' ? 'Inactive' : 'Active').subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.notice.set(writeError(withPermissionSentence(error, 'college.manageDepartments'), DEPARTMENT_ACTION_ERROR)),
    });
  }
}
