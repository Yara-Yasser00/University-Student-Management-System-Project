import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideBookOpen, LucideBuilding2, LucideGraduationCap, LucidePencil, LucideUsers } from '@lucide/angular';
import { CollegeDepartmentRecord, academicRankLabel, isGeneralDivisionLevel } from '../../../models';
import { BarRow, Bars } from '../../../shared/bars/bars';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { EMPTY_VALUE, GENERAL_DIVISION, groupedText } from '../../../shared/format/portal-format';
import { MetricCard } from '../../../shared/metric-card/metric-card';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { CollegeAdminService } from '../college-admin.service';
import { departmentCourseTypeText, isNotFound, loadError } from '../college-format';
import { injectCollegeName } from '../college-context';
import { DepartmentFormDialog } from './department-form-dialog';

export const DEPARTMENT_RECORD_LOAD_ERROR = 'Cannot load this department. Try again in a moment.';

@Component({
  selector: 'app-college-department-record-page',
  imports: [PageHeading, PageHeadingAction, MetricCard, Bars, PersonCell, EmptyState, DepartmentFormDialog, LucideArrowLeft, LucidePencil, LucideAlertTriangle],
  templateUrl: './college-department-record.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeDepartmentRecordPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly collegeName = injectCollegeName();
  protected readonly icons = { book: LucideBookOpen, users: LucideUsers };
  protected readonly record = signal<CollegeDepartmentRecord | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);
  protected readonly editing = signal(false);

  protected readonly view = computed(() => {
    const r = this.record();
    if (!r) return null;
    const levels: BarRow[] = r.studentsByLevel.map((row) => ({ label: row.level, value: row.count, note: isGeneralDivisionLevel(row.level) ? GENERAL_DIVISION : undefined }));
    return {
      eyebrow: `Departments · ${r.code}`,
      description: `Head of Department: ${r.headName ?? EMPTY_VALUE}`,
      metrics: [
        { label: 'Students', value: groupedText(r.metrics.students), detail: 'Junior and Senior', icon: LucideUsers, tone: 'teal' as const },
        { label: 'Courses', value: String(r.metrics.courses), detail: 'In the catalogue', icon: LucideBookOpen, tone: 'gold' as const },
        { label: 'Instructors', value: String(r.metrics.instructors), detail: 'Faculty members', icon: LucideGraduationCap, tone: 'coral' as const },
        { label: 'Status', value: r.status, detail: this.collegeName(), icon: LucideBuilding2, tone: 'navy' as const },
      ],
      levels,
      levelMax: Math.max(1, ...levels.map((row) => row.value)),
      instructors: r.instructors.map((row) => ({ ...row, rank: academicRankLabel(row.academicRank) })),
      courses: r.courses.map((row) => ({ ...row, type: departmentCourseTypeText(row.activityType) })),
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.editing.set(false);
      this.record.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.department(this.id).subscribe({
      next: (record) => {
        this.loading.set(false);
        this.record.set(record);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, DEPARTMENT_RECORD_LOAD_ERROR));
      },
    });
  }

  protected back(): void {
    void this.router.navigateByUrl('/admin/college/departments');
  }

  protected onSaved(): void {
    this.editing.set(false);
    this.load();
  }
}
