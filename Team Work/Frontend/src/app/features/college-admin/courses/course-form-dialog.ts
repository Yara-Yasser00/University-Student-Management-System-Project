import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { ACADEMIC_LEVEL_ORDER, AcademicLevel, ActivityType, CollegeCourseRecord, CollegeCourseRow, CollegeCourseWrite, CollegeDepartmentOption, CourseLookup } from '../../../models';
import { Field } from '../../../shared/field/field';
import { Modal } from '../../../shared/modal/modal';
import { CollegeAdminService } from '../college-admin.service';
import { courseTypeText, departmentsHint, splitFieldErrors, writeError } from '../college-format';

const PLACED_KEYS: readonly string[] = ['code', 'name', 'level', 'creditHours', 'activityType', 'prerequisiteCourseID', 'departmentIDs'];

export const COURSE_REQUIRED_MESSAGE = 'Enter the course code and name.';
export const COURSE_SAVE_ERROR = 'Could not save the course. Try again in a moment.';
export const COURSE_CREDIT_OPTIONS: readonly number[] = [1, 2, 3, 4];
export const COURSE_TYPE_OPTIONS: readonly ActivityType[] = [ActivityType.Section, ActivityType.Lab, ActivityType.None];

export interface CourseFormValue {
  code: string;
  name: string;
  level: AcademicLevel;
  creditHours: number;
  activityType: ActivityType;
  prerequisiteCourseID: string;
  departmentIDs: number[];
}

export function newCourseForm(departmentID: number | null): CourseFormValue {
  return { code: '', name: '', level: 'Freshman', creditHours: 3, activityType: 'Section', prerequisiteCourseID: '', departmentIDs: departmentID === null ? [] : [departmentID] };
}

export function courseFormFrom(row: CollegeCourseRow): CourseFormValue {
  return {
    code: row.code,
    name: row.name,
    level: row.level,
    creditHours: row.creditHours,
    activityType: row.activityType,
    prerequisiteCourseID: row.prerequisite ? String(row.prerequisite.courseID) : '',
    departmentIDs: row.departments.map((dept) => dept.departmentID),
  };
}

export function courseWriteBody(form: CourseFormValue): CollegeCourseWrite {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    level: form.level,
    creditHours: form.creditHours,
    activityType: form.activityType,
    prerequisiteCourseID: form.prerequisiteCourseID ? Number(form.prerequisiteCourseID) : null,
    departmentIDs: form.departmentIDs,
  };
}

export function prerequisiteOptions(items: readonly CourseLookup[], courseID: number | null, currentID: number | null): { courseID: number; label: string }[] {
  return items
    .filter((item) => item.courseID !== courseID && (item.status === 'Active' || item.courseID === currentID))
    .map((item) => ({ courseID: item.courseID, label: `${item.code} · ${item.name}` }));
}

@Component({
  selector: 'app-course-form-dialog',
  imports: [Modal, Field, LucideSave],
  templateUrl: './course-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class CourseFormDialog implements OnInit {
  private readonly service = inject(CollegeAdminService);

  readonly record = input<CollegeCourseRow | null>(null);
  readonly scopeName = input.required<string>();
  readonly departmentID = input<number | null>(null);
  readonly departments = input.required<readonly CollegeDepartmentOption[]>();
  readonly closed = output<void>();
  readonly saved = output<CollegeCourseRecord>();

  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly credits = COURSE_CREDIT_OPTIONS;
  protected readonly types = COURSE_TYPE_OPTIONS.map((value) => ({ value, label: courseTypeText(value) }));
  protected readonly form = signal<CourseFormValue>(newCourseForm(null));
  protected readonly lookup = signal<CourseLookup[]>([]);
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);
  protected readonly editing = computed(() => this.record() !== null);
  protected readonly title = computed(() => {
    const record = this.record();
    return record ? `Edit ${record.code}` : 'Add course';
  });
  protected readonly prerequisites = computed(() => {
    const record = this.record();
    const fromRecord = record?.prerequisite ?? null;
    const options = prerequisiteOptions(this.lookup(), record?.courseID ?? null, fromRecord?.courseID ?? null);
    if (fromRecord && !options.some((item) => item.courseID === fromRecord.courseID)) options.unshift({ courseID: fromRecord.courseID, label: `${fromRecord.code} · ${fromRecord.name}` });
    return options;
  });
  protected readonly offerable = computed(() => this.departments().filter((dept) => dept.status === 'Active'));
  protected readonly hint = computed(() => {
    const ids = this.form().departmentIDs;
    return departmentsHint(this.departments().filter((dept) => ids.includes(dept.departmentID)).map((dept) => dept.code));
  });

  ngOnInit(): void {
    const record = this.record();
    this.form.set(record ? courseFormFrom(record) : newCourseForm(this.departmentID()));
    this.service.courseLookup().subscribe({ next: (items) => this.lookup.set(items), error: () => undefined });
  }

  protected set<K extends keyof CourseFormValue>(key: K, value: CourseFormValue[K]): void {
    this.form.update((form) => ({ ...form, [key]: value }));
    this.clearFieldError(key === 'prerequisiteCourseID' ? 'prerequisiteCourseID' : key);
  }

  protected toggleDepartment(departmentID: number): void {
    const ids = this.form().departmentIDs;
    const next = ids.includes(departmentID) ? ids.filter((id) => id !== departmentID) : [...ids, departmentID];
    this.set('departmentIDs', this.departments().map((dept) => dept.departmentID).filter((id) => next.includes(id)));
    this.clearFieldError('departmentIDs');
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    if (!form.code.trim() || !form.name.trim()) {
      this.error.set(COURSE_REQUIRED_MESSAGE);
      return;
    }
    this.error.set('');
    this.fieldErrors.set({});
    this.saving.set(true);
    const record = this.record();
    const fail = (error: unknown) => {
      this.saving.set(false);
      if (isApiError(error) && (error.status === 400 || error.status === 409) && error.fieldErrors && Object.keys(error.fieldErrors).length) {
        const { fields, notice } = splitFieldErrors(error.fieldErrors, PLACED_KEYS);
        this.fieldErrors.set(fields);
        this.error.set(notice);
      } else {
        this.error.set(writeError(withPermissionSentence(error, 'college.manageCourses'), COURSE_SAVE_ERROR));
      }
    };
    const done = (answer: CollegeCourseRecord) => {
      this.saving.set(false);
      this.saved.emit(answer);
    };
    const body = courseWriteBody(form);
    if (record) this.service.updateCourse(record.courseID, body).subscribe({ next: done, error: fail });
    else this.service.createCourse(body).subscribe({ next: done, error: fail });
  }

  private clearFieldError(key: string): void {
    if (this.fieldErrors()[key]) this.fieldErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }
}
