import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideBarChart3 } from '@lucide/angular';
import { CollegeStatistics, StatisticsOutcome, TermLookup } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { GENERAL_DIVISION, departmentLabel, groupedText } from '../../../shared/format/portal-format';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { Ring } from '../../../shared/ring/ring';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import { isNotFound, loadError, statisticsTermText } from '../college-format';

export const STATISTICS_DESCRIPTION = 'Pass and fail outcomes by department and level for a published term.';
export const STATISTICS_LOAD_ERROR = 'Cannot load the statistics. Try again in a moment.';
export const NO_PUBLISHED_RESULTS = 'No published results yet.';
export const NO_FAILED_RESULTS = 'No failed course results in this term.';
export const COURSE_RESULTS_NOTE = 'course results';
export const FAILURE_ROWS_SHOWN = 6;

interface StatCard extends StatisticsOutcome {
  name: string;
  key: string;
}

@Component({
  selector: 'app-college-statistics-page',
  imports: [PageHeading, PageHeadingAction, Ring, EmptyState, LucideAlertTriangle],
  templateUrl: './college-statistics.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeStatisticsPage {
  private readonly service = inject(CollegeAdminService);
  private readonly collegeName = injectCollegeName();

  protected readonly description = STATISTICS_DESCRIPTION;
  protected readonly note = COURSE_RESULTS_NOTE;
  protected readonly noResults = NO_PUBLISHED_RESULTS;
  protected readonly noFailures = NO_FAILED_RESULTS;
  protected readonly emptyIcon = LucideBarChart3;
  protected readonly termText = statisticsTermText;
  protected readonly generalDivision = GENERAL_DIVISION;

  protected readonly data = signal<CollegeStatistics | null>(null);
  protected readonly terms = signal<TermLookup[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly empty = signal(false);
  private requestNumber = 0;

  protected readonly eyebrow = computed(() => {
    const data = this.data();
    return [this.collegeName(), data ? statisticsTermText(data.term) : ''].filter(Boolean).join(' · ');
  });
  protected readonly departments = computed<StatCard[]>(() =>
    (this.data()?.byDivision ?? []).map((row, index) => ({
      ...row,
      name: row.departmentID === null ? GENERAL_DIVISION : departmentLabel(row.departmentName),
      key: row.departmentID === null ? 'general' : String(row.departmentID ?? index),
    })),
  );
  protected readonly levels = computed<StatCard[]>(() => (this.data()?.byLevel ?? []).map((row) => ({ ...row, name: row.level, key: row.level.toLowerCase() })));
  protected readonly failures = computed(() => (this.data()?.topFailureCourses ?? []).slice(0, FAILURE_ROWS_SHOWN));
  protected readonly totalText = computed(() => groupedText(this.data()?.assessedTotal ?? 0));
  protected readonly termOptions = computed(() => {
    const data = this.data();
    const list = this.terms();
    if (data && !list.some((term) => term.termID === data.term.termID)) return [{ ...data.term, isCurrent: false }, ...list];
    return list;
  });

  constructor() {
    this.service.termsWithResults().subscribe({ next: (terms) => this.terms.set(terms), error: () => undefined });
    this.load(null);
  }

  protected load(termID: number | null = this.data()?.term.termID ?? null): void {
    this.error.set('');
    this.empty.set(false);
    this.loading.set(true);
    const number = ++this.requestNumber;
    this.service.statistics(termID).subscribe({
      next: (data) => {
        if (number !== this.requestNumber) return;
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        if (number !== this.requestNumber) return;
        this.loading.set(false);
        this.data.set(null);
        if (isNotFound(error)) this.empty.set(true);
        else this.error.set(loadError(error, STATISTICS_LOAD_ERROR));
      },
    });
  }

  protected selectTerm(event: Event): void {
    this.load(Number((event.target as HTMLSelectElement).value));
  }

  protected barWidth(rate: number): number {
    return Math.min(100, rate * 2);
  }
}
