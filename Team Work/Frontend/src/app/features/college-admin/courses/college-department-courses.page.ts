import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideBookOpen, LucideEye, LucidePencil, LucidePlus, LucidePower, LucideSearch } from '@lucide/angular';
import { ACADEMIC_LEVEL_ORDER, AcademicLevel, CollegeCourseRow, CollegeDepartmentOption, GENERAL_COURSES_CODE } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { countText, courseRefText, courseTypeText, isNotFound, loadError, sharedNote, writeError } from '../college-format';
import { CourseFormDialog } from './course-form-dialog';

export const COURSES_LOAD_ERROR = 'Cannot load the courses. Try again in a moment.';
export const COURSE_ACTION_ERROR = 'Could not change the course. Try again in a moment.';
export const GENERAL_COURSES_DESCRIPTION = 'Courses offered to all departments of the college. Instructors are assigned each term in the Lecture Schedule.';
export const DEPARTMENT_COURSES_DESCRIPTION = 'Course catalogue for this department, including courses shared with other departments. Instructors are assigned each term in the Lecture Schedule.';

export interface CourseScope {
  inactive?: boolean;
  key: string;
  general: boolean;
  departmentID: number | null;
  name: string;
  title: string;
  eyebrow: string;
}

export function courseScope(key: string, departments: readonly CollegeDepartmentOption[]): CourseScope | null {
  if (key === GENERAL_COURSES_CODE) return { key, general: true, departmentID: null, name: 'General Courses', title: 'General courses', eyebrow: 'Courses · General' };
  const dept = /^\d+$/.test(key) ? departments.find((item) => item.departmentID === Number(key)) : undefined;
  return dept ? { key, general: false, departmentID: dept.departmentID, name: dept.name, title: `${dept.name} courses`, eyebrow: `Courses · ${dept.code}`, inactive: dept.status !== 'Active' } : null;
}

export const INACTIVE_DEPARTMENT_TEXT = 'This department is inactive. New courses cannot be added to it.';

export function courseToggleText(row: Pick<CollegeCourseRow, 'code' | 'status'>): { title: string; body: string; label: string; danger: boolean } {
  const deactivate = row.status === 'Active';
  return {
    title: `${deactivate ? 'Deactivate' : 'Activate'} ${row.code}?`,
    body: deactivate ? 'The course stays in student records but cannot be offered in new terms.' : 'The course can be offered again.',
    label: deactivate ? 'Deactivate' : 'Activate',
    danger: deactivate,
  };
}

@Component({
  selector: 'app-college-department-courses-page',
  imports: [PageHeading, PageHeadingAction, StatusPill, EmptyState, Confirm, Notice, CourseFormDialog, LucideArrowLeft, LucidePlus, LucideSearch, LucideEye, LucidePencil, LucidePower, LucideAlertTriangle],
  templateUrl: './college-department-courses.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeDepartmentCoursesPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private key = '';

  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly bookIcon = LucideBookOpen;
  protected readonly departments = signal<CollegeDepartmentOption[]>([]);
  protected readonly scope = signal<CourseScope | null>(null);
  protected readonly notFound = signal(false);
  protected readonly items = signal<CollegeCourseRow[] | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly search = signal('');
  protected readonly level = signal<AcademicLevel | ''>('');
  protected readonly form = signal<'add' | CollegeCourseRow | null>(null);
  protected readonly confirming = signal<CollegeCourseRow | null>(null);
  protected readonly notice = signal('');

  protected readonly inactiveText = INACTIVE_DEPARTMENT_TEXT;
  protected readonly description = computed(() => (this.scope()?.general ? GENERAL_COURSES_DESCRIPTION : DEPARTMENT_COURSES_DESCRIPTION));
  protected readonly rows = computed(() =>
    (this.items() ?? []).map((row) => ({ ...row, shared: sharedNote(row), type: courseTypeText(row.activityType), prerequisiteText: courseRefText(row.prerequisite) })),
  );
  protected readonly count = computed(() => countText(this.items()?.length ?? 0, 'course'));
  protected readonly confirmText = computed(() => {
    const row = this.confirming();
    return row ? courseToggleText(row) : null;
  });
  protected readonly editRecord = computed(() => {
    const form = this.form();
    return form === 'add' ? null : form;
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.key = params.get('department') ?? '';
      this.form.set(null);
      this.confirming.set(null);
      this.notice.set('');
      this.notFound.set(false);
      this.scope.set(null);
      this.items.set(null);
      this.load();
    });
  }

  protected start(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.departments().subscribe({
      next: (departments) => {
        this.departments.set(departments);
        const scope = courseScope(this.key, departments);
        this.scope.set(scope);
        if (!scope) {
          this.loading.set(false);
          this.notFound.set(true);
          return;
        }
        this.load();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, COURSES_LOAD_ERROR));
      },
    });
  }

  protected load(): void {
    const scope = this.scope();
    if (!scope) {
      this.start();
      return;
    }
    this.error.set('');
    this.loading.set(true);
    const query = { search: this.search(), level: this.level() };
    const request = scope.general ? this.service.generalCourses(query) : this.service.departmentCourses(scope.departmentID!, query);
    request.subscribe({
      next: (data) => {
        this.items.set(data.items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, COURSES_LOAD_ERROR));
      },
    });
  }

  protected onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
    this.load();
  }

  protected onLevel(event: Event): void {
    this.level.set((event.target as HTMLSelectElement).value as AcademicLevel | '');
    this.load();
  }

  protected allDepartments(): void {
    void this.router.navigateByUrl('/admin/college/courses');
  }

  protected view(row: CollegeCourseRow): void {
    void this.router.navigateByUrl(`/admin/college/courses/${this.key}/${row.courseID}`);
  }

  protected onSaved(): void {
    this.form.set(null);
    this.load();
  }

  protected confirmToggle(): void {
    const row = this.confirming();
    if (!row) return;
    this.confirming.set(null);
    this.service.setCourseStatus(row.courseID, row.status === 'Active' ? 'Inactive' : 'Active').subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.notice.set(writeError(withPermissionSentence(error, 'college.manageCourses'), COURSE_ACTION_ERROR)),
    });
  }
}
