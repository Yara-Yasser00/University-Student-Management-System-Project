import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight, LucideAward } from '@lucide/angular';
import { ACADEMIC_LEVEL_ORDER, AcademicLevel, CollegeResultRow, CollegeResults, ResultStatus, termLabel } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import { countText, loadError, passRateTone } from '../college-format';

export const RESULTS_DESCRIPTION = 'Review results submitted by instructors, approve or return them, then publish to students.';
export const RESULTS_LOAD_ERROR = 'Cannot load the results. Try again in a moment.';
export const RESULT_STATUS_OPTIONS: readonly ResultStatus[] = ['Draft', 'Submitted', 'Approved', 'Returned', 'Published'];

@Component({
  selector: 'app-college-results-page',
  imports: [PageHeading, StatusPill, EmptyState, LucideArrowRight, LucideAlertTriangle],
  templateUrl: './college-results.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeResultsPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly collegeName = injectCollegeName();

  protected readonly description = RESULTS_DESCRIPTION;
  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly statuses = RESULT_STATUS_OPTIONS;
  protected readonly emptyIcon = LucideAward;
  protected readonly rateTone = passRateTone;

  protected readonly level = signal<AcademicLevel | ''>('');
  protected readonly status = signal<ResultStatus | ''>('');
  protected readonly data = signal<CollegeResults | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  private requestNumber = 0;

  protected readonly eyebrow = computed(() => {
    const data = this.data();
    return [this.collegeName(), data ? termLabel(data.term) : ''].filter(Boolean).join(' · ');
  });
  protected readonly cards = computed(() => {
    const counts = this.data()?.counts;
    if (!counts) return [];
    return [
      { label: 'Draft', value: counts.draft + counts.returned, caption: 'Instructor still entering', cls: 'stat-muted', key: 'draft' },
      { label: 'Submitted', value: counts.submitted, caption: 'Waiting for your approval', cls: 'stat-late', key: 'submitted' },
      { label: 'Approved', value: counts.approved, caption: 'Ready to publish', cls: 'stat-total', key: 'approved' },
      { label: 'Published', value: counts.published, caption: 'Visible to students', cls: 'stat-present', key: 'published' },
    ];
  });
  protected readonly countText = computed(() => countText(this.data()?.items.length ?? 0, 'course'));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    const number = ++this.requestNumber;
    this.service.results(this.level(), this.status()).subscribe({
      next: (data) => {
        if (number !== this.requestNumber) return;
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        if (number !== this.requestNumber) return;
        this.loading.set(false);
        this.data.set(null);
        this.error.set(loadError(error, RESULTS_LOAD_ERROR));
      },
    });
  }

  protected selectLevel(event: Event): void {
    this.level.set((event.target as HTMLSelectElement).value as AcademicLevel | '');
    this.load();
  }

  protected selectStatus(event: Event): void {
    this.status.set((event.target as HTMLSelectElement).value as ResultStatus | '');
    this.load();
  }

  protected open(row: CollegeResultRow): void {
    void this.router.navigateByUrl(`/admin/college/results/${row.offeringID}`);
  }

  protected code(row: CollegeResultRow): string {
    return row.courseCode.replace(' ', '-');
  }
}
