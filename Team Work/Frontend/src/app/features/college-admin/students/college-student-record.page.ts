import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideBookOpen, LucidePencil } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { CollegeDepartmentOption, CollegeStudentRecord, InstructorLookup } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { EMPTY_VALUE, departmentLabel, display } from '../../../shared/format/portal-format';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { LookupsService } from '../../../core/lookups/lookups.service';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { Ring } from '../../../shared/ring/ring';
import { StatCard } from '../../../shared/stat-card/stat-card';
import { CollegeAdminService } from '../college-admin.service';
import { injectTermLabel } from '../college-context';
import { gpaText, isNotFound, lectureSlot, loadError } from '../college-format';
import { StudentFormDialog } from './student-form-dialog';

export const STUDENT_RECORD_LOAD_ERROR = 'Cannot load this student. Try again in a moment.';

@Component({
  selector: 'app-college-student-record-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, Ring, StatCard, EmptyState, StudentFormDialog, LucideArrowLeft, LucidePencil, LucideAlertTriangle],
  templateUrl: './college-student-record.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeStudentRecordPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly lookups = inject(LookupsService);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly term = injectTermLabel();
  protected readonly bookIcon = LucideBookOpen;
  protected readonly record = signal<CollegeStudentRecord | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);
  protected readonly editing = signal(false);
  protected readonly departments = signal<CollegeDepartmentOption[]>([]);
  protected readonly instructors = signal<InstructorLookup[]>([]);

  protected readonly view = computed(() => {
    const r = this.record();
    if (!r) return null;
    const department = departmentLabel(r.departmentName);
    const college = this.lookups.collegeName(r.collegeCode);
    return {
      eyebrow: `Students · ${r.level}`,
      description: college ? `${department} · ${college}` : department,
      strip: [
        ['Student ID', r.loginID],
        ['Level', r.level],
        ['Department', department],
        ['Academic Advisor', r.advisorName ?? EMPTY_VALUE],
        ['Status', r.status],
        ['University Email', r.email],
      ] as const,
      progress: r.graduationCredits ? Math.round((r.earnedCredits / r.graduationCredits) * 100) : 0,
      progressText: `${r.earnedCredits} / ${r.graduationCredits} credits`,
      gpa: gpaText(r.cumulativeGPA),
      mobile: display(r.mobile),
      gender: display(r.gender),
      courses: r.currentCourses.map((course) => ({ ...course, slot: lectureSlot(course.lectureDay, course.lectureStart, course.lectureEnd) })),
    };
  });

  constructor() {
    this.lookups.loadColleges();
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
    this.service.student(this.id).subscribe({
      next: (record) => {
        this.loading.set(false);
        this.record.set(record);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, STUDENT_RECORD_LOAD_ERROR));
      },
    });
  }

  protected back(): void {
    void this.router.navigateByUrl('/admin/college/students');
  }

  protected edit(): void {
    if (this.departments().length) {
      this.editing.set(true);
      return;
    }
    forkJoin({ departments: this.service.departments(), instructors: this.service.instructorLookup() }).subscribe({
      next: ({ departments, instructors }) => {
        this.departments.set(departments);
        this.instructors.set(instructors);
        this.editing.set(true);
      },
      error: (error: unknown) => this.error.set(loadError(error, STUDENT_RECORD_LOAD_ERROR)),
    });
  }

  protected onUpdated(record: CollegeStudentRecord): void {
    this.editing.set(false);
    this.record.set(record);
  }
}
