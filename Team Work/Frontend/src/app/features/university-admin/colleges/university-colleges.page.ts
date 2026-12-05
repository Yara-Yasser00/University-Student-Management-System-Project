import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideEye, LucidePencil, LucidePlus, LucidePower, LucideSearch } from '@lucide/angular';
import { UniversityCollegeRecord, UniversityCollegeRow } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { EMPTY_VALUE } from '../../../shared/format/portal-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { loadError, writeError } from '../../college-admin/college-format';
import { collegeToggleText, formatCount } from '../university-format';
import { UniversityAdminService } from '../university-admin.service';
import { injectUniversityEyebrow } from '../university-context';
import { CollegeFormDialog } from './college-form-dialog';

export const COLLEGES_LOAD_ERROR = 'Cannot load the colleges. Try again in a moment.';
export const COLLEGE_ACTION_ERROR = 'Could not change the college. Try again in a moment.';

@Component({
  selector: 'app-university-colleges-page',
  imports: [PageHeading, PageHeadingAction, PersonCell, StatusPill, EmptyState, Confirm, Notice, CollegeFormDialog, LucidePlus, LucideSearch, LucideEye, LucidePencil, LucidePower, LucideAlertTriangle],
  templateUrl: './university-colleges.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityCollegesPage {
  private readonly service = inject(UniversityAdminService);
  private readonly router = inject(Router);

  protected readonly eyebrow = injectUniversityEyebrow();
  protected readonly searchIcon = LucideSearch;
  protected readonly empty = EMPTY_VALUE;
  protected readonly formatCount = formatCount;
  protected readonly items = signal<UniversityCollegeRow[] | null>(null);
  protected readonly totalCount = signal(0);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly search = signal('');

  protected readonly form = signal<'add' | UniversityCollegeRecord | null>(null);
  protected readonly confirming = signal<UniversityCollegeRow | null>(null);
  protected readonly notice = signal('');

  protected readonly confirmText = computed(() => {
    const row = this.confirming();
    return row ? collegeToggleText(row) : null;
  });
  protected readonly editRecord = computed(() => {
    const form = this.form();
    return form === 'add' ? null : form;
  });

  protected isSample(row: UniversityCollegeRow): boolean {
    return this.service.isSample(row);
  }

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.colleges(this.search()).subscribe({
      next: (page) => {
        this.items.set(page.items);
        this.totalCount.set(page.totalCount);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, COLLEGES_LOAD_ERROR));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.load();
  }

  protected view(row: UniversityCollegeRow): void {
    void this.router.navigateByUrl(`/admin/system/colleges/${encodeURIComponent(row.collegeCode)}`);
  }

  protected edit(row: UniversityCollegeRow): void {
    this.service.college(row.collegeCode).subscribe({
      next: (record) => this.form.set(record),
      error: (error: unknown) => this.notice.set(writeError(error, COLLEGES_LOAD_ERROR)),
    });
  }

  protected onSaved(): void {
    this.form.set(null);
    this.load();
  }

  protected confirmToggle(): void {
    const row = this.confirming();
    if (!row) return;
    this.confirming.set(null);
    this.service.setCollegeStatus(row.collegeCode, row.status === 'Active' ? 'Inactive' : 'Active').subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.notice.set(writeError(error, COLLEGE_ACTION_ERROR)),
    });
  }
}
