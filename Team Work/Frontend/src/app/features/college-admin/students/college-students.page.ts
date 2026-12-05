import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideEye, LucidePencil, LucidePlus, LucidePower, LucideSearch, LucideUsers } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  CollegeDepartmentOption,
  CollegeStudentRecord,
  CollegeStudentRow,
  Created,
  EntityStatus,
  InstructorLookup,
  PagedResult,
} from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { EMPTY_VALUE, GENERAL_DIVISION, departmentLabel } from '../../../shared/format/portal-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { Pagination } from '../../../shared/pagination/pagination';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { AccountCreatedDialog } from '../shared/account-created-dialog';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeEyebrow } from '../college-context';
import { countText, gpaText, loadError, writeError } from '../college-format';
import { StudentFormDialog } from './student-form-dialog';

export const STUDENTS_LOAD_ERROR = 'Cannot load the students. Try again in a moment.';
export const STUDENT_ACTION_ERROR = 'Could not change the student. Try again in a moment.';
export const STUDENTS_PAGE_SIZE = 10;
export const GENERAL_FILTER = 'general';

export function studentToggleText(row: Pick<CollegeStudentRow, 'nameEn' | 'loginID' | 'status'>): { title: string; body: string; label: string; danger: boolean } {
  const deactivate = row.status === 'Active';
  return {
    title: `${deactivate ? 'Deactivate' : 'Activate'} student?`,
    body: `${deactivate ? 'Deactivating' : 'Activating'} ${row.nameEn} (${row.loginID}) ${deactivate ? 'blocks sign-in and registration until the record is activated again.' : 'restores sign-in and registration.'}`,
    label: deactivate ? 'Deactivate' : 'Activate',
    danger: deactivate,
  };
}

@Component({
  selector: 'app-college-students-page',
  imports: [PageHeading, PageHeadingAction, PersonCell, StatusPill, Pagination, EmptyState, Confirm, Notice, StudentFormDialog, AccountCreatedDialog, LucidePlus, LucideSearch, LucideEye, LucidePencil, LucidePower, LucideAlertTriangle],
  templateUrl: './college-students.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeStudentsPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);

  protected readonly eyebrow = injectCollegeEyebrow();
  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly generalFilter = GENERAL_FILTER;
  protected readonly generalDivision = GENERAL_DIVISION;
  protected readonly usersIcon = LucideUsers;

  protected readonly data = signal<PagedResult<CollegeStudentRow> | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly departments = signal<CollegeDepartmentOption[]>([]);
  protected readonly instructors = signal<InstructorLookup[]>([]);

  protected readonly search = signal('');
  protected readonly level = signal<AcademicLevel | ''>('');
  protected readonly department = signal('');
  protected readonly status = signal<EntityStatus | ''>('');
  protected readonly page = signal(1);

  protected readonly form = signal<'add' | CollegeStudentRecord | null>(null);
  protected readonly confirming = signal<CollegeStudentRow | null>(null);
  protected readonly notice = signal('');
  protected readonly created = signal<Created<CollegeStudentRecord> | null>(null);

  protected readonly rows = computed(() =>
    (this.data()?.items ?? []).map((row) => ({
      ...row,
      department: departmentLabel(row.departmentName),
      advisor: row.advisorName ?? EMPTY_VALUE,
      gpa: gpaText(row.cumulativeGPA),
    })),
  );
  protected readonly pages = computed(() => {
    const data = this.data();
    return data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1;
  });
  protected readonly count = computed(() => countText(this.data()?.totalCount ?? 0, 'student'));
  protected readonly confirmText = computed(() => {
    const row = this.confirming();
    return row ? studentToggleText(row) : null;
  });
  protected readonly editRecord = computed(() => {
    const form = this.form();
    return form === 'add' ? null : form;
  });

  constructor() {
    this.load();
    forkJoin({ departments: this.service.departments(), instructors: this.service.instructorLookup() }).subscribe({
      next: ({ departments, instructors }) => {
        this.departments.set(departments);
        this.instructors.set(instructors);
      },
      error: () => undefined,
    });
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    const department = this.department();
    this.service
      .students({
        search: this.search(),
        level: this.level(),
        departmentID: department && department !== GENERAL_FILTER ? Number(department) : null,
        general: department === GENERAL_FILTER,
        status: this.status(),
        page: this.page(),
        pageSize: STUDENTS_PAGE_SIZE,
      })
      .subscribe({
        next: (data) => {
          this.data.set(data);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(loadError(error, STUDENTS_LOAD_ERROR));
        },
      });
  }

  protected filter(apply: () => void): void {
    apply();
    this.page.set(1);
    this.load();
  }

  protected onSearch(event: Event): void {
    this.filter(() => this.search.set((event.target as HTMLInputElement).value));
  }

  protected onLevel(event: Event): void {
    this.filter(() => this.level.set((event.target as HTMLSelectElement).value as AcademicLevel | ''));
  }

  protected onDepartment(event: Event): void {
    this.filter(() => this.department.set((event.target as HTMLSelectElement).value));
  }

  protected onStatus(event: Event): void {
    this.filter(() => this.status.set((event.target as HTMLSelectElement).value as EntityStatus | ''));
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }

  protected view(row: CollegeStudentRow): void {
    void this.router.navigateByUrl(`/admin/college/students/${row.studentID}`);
  }

  protected add(): void {
    this.form.set('add');
  }

  protected edit(row: CollegeStudentRow): void {
    this.service.student(row.studentID).subscribe({
      next: (record) => this.form.set(record),
      error: (error: unknown) => this.notice.set(writeError(error, STUDENTS_LOAD_ERROR)),
    });
  }

  protected closeForm(): void {
    this.form.set(null);
  }

  protected onUpdated(): void {
    this.form.set(null);
    this.load();
  }

  protected onCreated(answer: Created<CollegeStudentRecord>): void {
    this.form.set(null);
    this.created.set(answer);
    this.load();
  }

  protected doneCreated(): void {
    this.created.set(null);
  }

  protected toggle(row: CollegeStudentRow): void {
    this.confirming.set(row);
  }

  protected confirmToggle(): void {
    const row = this.confirming();
    if (!row) return;
    this.confirming.set(null);
    this.service.setStudentStatus(row.studentID, row.status === 'Active' ? 'Inactive' : 'Active').subscribe({
      next: () => this.load(),
      error: (error: unknown) => this.notice.set(writeError(withPermissionSentence(error, 'college.manageStudents'), STUDENT_ACTION_ERROR)),
    });
  }
}
