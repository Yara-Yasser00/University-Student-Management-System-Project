import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideBookOpen, LucideCalendarClock, LucideLayers, LucidePencil, LucideUsers } from '@lucide/angular';
import { CollegeDepartmentOption, CollegeInstructorRecord, academicRankLabel } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { departmentLabel, display } from '../../../shared/format/portal-format';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { MetricCard } from '../../../shared/metric-card/metric-card';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { CollegeAdminService } from '../college-admin.service';
import { injectTermLabel } from '../college-context';
import { gpaText, isNotFound, lectureSlot, loadError } from '../college-format';
import { InstructorFormDialog } from './instructor-form-dialog';

export const INSTRUCTOR_RECORD_LOAD_ERROR = 'Cannot load this instructor. Try again in a moment.';

@Component({
  selector: 'app-college-instructor-record-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, MetricCard, PersonCell, EmptyState, InstructorFormDialog, LucideArrowLeft, LucidePencil, LucideAlertTriangle],
  templateUrl: './college-instructor-record.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeInstructorRecordPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly term = injectTermLabel();
  protected readonly icons = { book: LucideBookOpen, users: LucideUsers };
  protected readonly record = signal<CollegeInstructorRecord | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);
  protected readonly editing = signal(false);
  protected readonly departments = signal<CollegeDepartmentOption[]>([]);

  protected readonly view = computed(() => {
    const r = this.record();
    if (!r) return null;
    const rank = academicRankLabel(r.academicRank);
    return {
      eyebrow: `Instructors · ${r.departmentName}`,
      description: r.specialization ? `${rank} · ${r.specialization}` : rank,
      strip: [
        ['Staff ID', r.loginID],
        ['Department', r.departmentName],
        ['Academic Rank', rank],
        ['University Email', r.email],
        ['Mobile', display(r.mobile)],
        ['Status', r.status],
      ] as const,
      metrics: [
        { label: 'Courses', value: String(r.metrics.courseCount), detail: 'This term', icon: LucideBookOpen, tone: 'teal' as const },
        { label: 'Teaching hours', value: String(r.metrics.teachingHours), detail: 'Lecture hours per week', icon: LucideCalendarClock, tone: 'gold' as const },
        { label: 'Advisees', value: String(r.metrics.adviseeCount), detail: 'Assigned students', icon: LucideUsers, tone: 'coral' as const },
        { label: 'Groups', value: String(r.metrics.groupCount), detail: 'Run by teaching assistants', icon: LucideLayers, tone: 'navy' as const },
      ],
      load: r.teachingLoad.map((row) => ({ ...row, slot: lectureSlot(row.lectureDay, row.lectureStart, row.lectureEnd) })),
      advisees: r.advisees.map((row) => ({ ...row, department: departmentLabel(row.departmentName), gpa: gpaText(row.cumulativeGPA) })),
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
    this.service.instructor(this.id).subscribe({
      next: (record) => {
        this.loading.set(false);
        this.record.set(record);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, INSTRUCTOR_RECORD_LOAD_ERROR));
      },
    });
  }

  protected back(): void {
    void this.router.navigateByUrl('/admin/college/instructors');
  }

  protected edit(): void {
    if (this.departments().length) {
      this.editing.set(true);
      return;
    }
    this.service.departments().subscribe({
      next: (list) => {
        this.departments.set(list);
        this.editing.set(true);
      },
      error: (error: unknown) => this.error.set(loadError(error, INSTRUCTOR_RECORD_LOAD_ERROR)),
    });
  }

  protected onUpdated(record: CollegeInstructorRecord): void {
    this.editing.set(false);
    this.record.set(record);
  }
}
