import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideBarChart3, LucideCheckCircle2, LucideLandmark, LucideUsers } from '@lucide/angular';
import { TermLookup, UniversityStatistics } from '../../../models';
import { BarRow, Bars } from '../../../shared/bars/bars';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { FAILED_LEGEND, PASS_MARK_LEGEND } from '../../../shared/format/grading-format';
import { percentText } from '../../../shared/format/portal-format';
import { MetricCard } from '../../../shared/metric-card/metric-card';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { Ring } from '../../../shared/ring/ring';
import { CollegeAdminService } from '../../college-admin/college-admin.service';
import { isNotFound, loadError, statisticsTermText } from '../../college-admin/college-format';
import { NO_PUBLISHED_RESULTS } from '../../college-admin/statistics/college-statistics.page';
import { UniversityAdminService } from '../university-admin.service';
import { formatCount } from '../university-format';

export const UNIVERSITY_STATISTICS_DESCRIPTION = 'Academic outcomes and enrollment across all colleges for a published term.';
export const UNIVERSITY_STATISTICS_LOAD_ERROR = 'Cannot load the statistics. Try again in a moment.';
export const NO_COLLEGE_RESULTS = 'No results yet';
export const NO_FAILED_RESULTS_TERM = 'No failed results in this term.';
export const UNIVERSITY_FAILURE_ROWS = 6;

const shortCollegeName = (name: string) => name.replace('Faculty of ', '');
const maxOf = (rows: readonly BarRow[]) => Math.max(1, ...rows.map((row) => row.value));

@Component({
  selector: 'app-university-statistics-page',
  imports: [PageHeading, PageHeadingAction, MetricCard, Ring, Bars, PersonCell, EmptyState, LucideAlertTriangle],
  templateUrl: './university-statistics.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityStatisticsPage {
  private readonly service = inject(UniversityAdminService);
  private readonly lookups = inject(CollegeAdminService);

  protected readonly description = UNIVERSITY_STATISTICS_DESCRIPTION;
  protected readonly noResults = NO_PUBLISHED_RESULTS;
  protected readonly noCollegeResults = NO_COLLEGE_RESULTS;
  protected readonly noFailures = NO_FAILED_RESULTS_TERM;
  protected readonly emptyIcon = LucideBarChart3;
  protected readonly termText = statisticsTermText;
  protected readonly formatCount = formatCount;

  protected readonly data = signal<UniversityStatistics | null>(null);
  protected readonly terms = signal<TermLookup[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly empty = signal(false);
  private requestNumber = 0;

  protected readonly view = computed(() => {
    const d = this.data();
    if (!d) return null;
    const levels: BarRow[] = d.byLevel.map((row) => ({ label: row.level, value: row.students, note: `${percentText(row.successRate)} passed` }));
    const colleges: BarRow[] = d.byCollege.map((row) => ({ label: shortCollegeName(row.collegeNameEn), value: row.students }));
    return {
      metrics: [
        { label: 'Course results assessed', value: formatCount(d.totals.assessed), detail: statisticsTermText(d.term), icon: LucideUsers, tone: 'teal' as const },
        { label: 'Passed', value: formatCount(d.totals.passed), detail: `${PASS_MARK_LEGEND} or more`, icon: LucideCheckCircle2, tone: 'gold' as const },
        { label: 'Failed', value: formatCount(d.totals.failed), detail: FAILED_LEGEND, icon: LucideAlertTriangle, tone: 'coral' as const },
        { label: 'Success rate', value: percentText(d.totals.successRate), detail: 'University-wide', icon: LucideLandmark, tone: 'navy' as const },
      ],
      levels,
      levelMax: maxOf(levels),
      colleges,
      collegeMax: maxOf(colleges),
      failures: d.topFailureCourses.slice(0, UNIVERSITY_FAILURE_ROWS),
    };
  });

  protected readonly termOptions = computed(() => {
    const data = this.data();
    const list = this.terms();
    if (data && !list.some((term) => term.termID === data.term.termID)) return [{ ...data.term, isCurrent: false }, ...list];
    return list;
  });

  constructor() {
    this.lookups.termsWithResults().subscribe({ next: (terms) => this.terms.set(terms), error: () => undefined });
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
        else this.error.set(loadError(error, UNIVERSITY_STATISTICS_LOAD_ERROR));
      },
    });
  }

  protected selectTerm(event: Event): void {
    this.load(Number((event.target as HTMLSelectElement).value));
  }
}
