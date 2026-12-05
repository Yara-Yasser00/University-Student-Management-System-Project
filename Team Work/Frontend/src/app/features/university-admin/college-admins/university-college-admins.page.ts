import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideEye, LucidePencil, LucidePlus, LucidePower, LucideSearch } from '@lucide/angular';
import { CollegeAdminRecord, CollegeAdminRow, CollegeLookup, Created, EntityStatus } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { AccountCreatedDialog } from '../../college-admin/shared/account-created-dialog';
import { loadError, writeError } from '../../college-admin/college-format';
import { adminToggleText, lastSignInText } from '../university-format';
import { UniversityAdminService } from '../university-admin.service';
import { injectUniversityEyebrow } from '../university-context';
import { AdminFormDialog } from './admin-form-dialog';

export const ADMINS_LOAD_ERROR = 'Cannot load the College Admins. Try again in a moment.';
export const ADMIN_ACTION_ERROR = 'Could not change the College Admin. Try again in a moment.';

@Component({
  selector: 'app-university-college-admins-page',
  imports: [PageHeading, PageHeadingAction, PersonCell, StatusPill, EmptyState, Confirm, Notice, AdminFormDialog, AccountCreatedDialog, LucidePlus, LucideSearch, LucideEye, LucidePencil, LucidePower, LucideAlertTriangle],
  templateUrl: './university-college-admins.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityCollegeAdminsPage {
  private readonly service = inject(UniversityAdminService);
  private readonly router = inject(Router);

  protected readonly eyebrow = injectUniversityEyebrow();
  protected readonly searchIcon = LucideSearch;
  protected readonly items = signal<CollegeAdminRow[] | null>(null);
  protected readonly totalCount = signal(0);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly colleges = signal<CollegeLookup[]>([]);
  protected readonly search = signal('');
  protected readonly college = signal('');
  protected readonly status = signal<EntityStatus | ''>('');

  protected readonly form = signal<'add' | CollegeAdminRecord | null>(null);
  protected readonly confirming = signal<CollegeAdminRow | null>(null);
  protected readonly notice = signal('');
  protected readonly created = signal<Created<CollegeAdminRecord> | null>(null);

  protected readonly rows = computed(() => {
    const now = new Date();
    return (this.items() ?? []).map((row) => ({ ...row, lastSignIn: lastSignInText(row.lastSignInAt, now), sample: this.service.isSample(row) }));
  });
  protected readonly confirmText = computed(() => {
    const row = this.confirming();
    return row ? adminToggleText(row) : null;
  });
  protected readonly editRecord = computed(() => {
    const form = this.form();
    return form === 'add' ? null : form;
  });

  constructor() {
    this.load();
    this.service.collegeLookup().subscribe({ next: (list) => this.colleges.set(list), error: () => undefined });
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.admins({ search: this.search(), collegeCode: this.college(), status: this.status() }).subscribe({
      next: (page) => {
        this.items.set(page.items);
        this.totalCount.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, ADMINS_LOAD_ERROR));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.load();
  }

  protected onCollege(event: Event): void {
    this.college.set((event.target as HTMLSelectElement).value);
    this.load();
  }

  protected onStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as EntityStatus | '');
    this.load();
  }

  protected view(row: CollegeAdminRow): void {
    void this.router.navigateByUrl(`/admin/system/college-admins/${row.adminID}`);
  }

  protected edit(row: CollegeAdminRow): void {
    this.service.admin(row.adminID).subscribe({
      next: (record) => this.form.set(record),
      error: (error: unknown) => this.notice.set(writeError(error, ADMINS_LOAD_ERROR)),
    });
  }

  protected onUpdated(): void {
    this.form.set(null);
    this.load();
  }

  protected onCreated(answer: Created<CollegeAdminRecord>): void {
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
    this.service.setAdminStatus(row.adminID, row.status === 'Active' ? 'Inactive' : 'Active').subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.notice.set(writeError(error, ADMIN_ACTION_ERROR)),
    });
  }
}
