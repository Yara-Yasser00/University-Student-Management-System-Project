import { refusedPermission, withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/auth/permissions.service';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  CollegeDepartmentOption,
  CollegeStudentCreate,
  CollegeStudentRecord,
  CollegeStudentUpdate,
  Created,
  InstructorLookup,
  isGeneralDivisionLevel,
} from '../../../models';
import { Field } from '../../../shared/field/field';
import { GENERAL_DIVISION } from '../../../shared/format/portal-format';
import { ContactRule, ruleErrors } from '../../../shared/format/contact-rules';
import { Modal } from '../../../shared/modal/modal';
import { CollegeAdminService } from '../college-admin.service';
import { NAME_TITLE_MESSAGE, splitFieldErrors, startsWithTitle, writeError } from '../college-format';

export const STUDENT_REQUIRED_MESSAGE = 'Enter the student name and university email.';
export const DEPARTMENT_MESSAGE = 'Choose a department. Junior and Senior students must belong to a department.';
export const STUDENT_SAVE_ERROR = 'Could not save the student. Try again in a moment.';
export const PREVIOUS_SCORE_MINIMUM = 75;
export const PREVIOUS_SCORE_MIN_MESSAGE = 'The previous score must be at least 75%.';
export const PREVIOUS_SCORE_RANGE_MESSAGE = 'The previous score must be between 0 and 100.';
export const GENERAL_DIVISION_DEPARTMENT_MESSAGE = 'Freshman and Sophomore students belong to the General Division and have no department.';

export interface StudentFormValue {
  nameEn: string;
  nameAr: string;
  nationalID: string;
  mobile: string;
  departmentID: string;
  level: AcademicLevel;
  advisorStaffID: string;
  guardianName: string;
  guardianOccupation: string;
  guardianMobile: string;
  city: string;
  certificateType: string;
  schoolName: string;
  graduationYear: string;
  previousScore: string;
}
type Key = keyof StudentFormValue;

const idOrNull = (value: string) => (value ? Number(value) : null);
const numberOrNull = (value: string) => (value.trim() === '' || Number.isNaN(Number(value)) ? null : Number(value));

export function studentUpdateBody(form: StudentFormValue): CollegeStudentUpdate {
  return {
    nameEn: form.nameEn.trim(),
    nameAr: form.nameAr.trim(),
    mobile: form.mobile.trim(),
    departmentID: isGeneralDivisionLevel(form.level) ? null : idOrNull(form.departmentID),
    level: form.level,
    advisorStaffID: idOrNull(form.advisorStaffID),
    guardianName: form.guardianName.trim(),
    guardianOccupation: form.guardianOccupation.trim() || null,
    guardianMobile: form.guardianMobile.trim(),
    city: form.city.trim(),
    certificateType: form.certificateType.trim(),
    schoolName: form.schoolName.trim(),
    graduationYear: numberOrNull(form.graduationYear),
    previousScore: numberOrNull(form.previousScore),
  };
}

export function studentCreateBody(form: StudentFormValue): CollegeStudentCreate {
  return { ...studentUpdateBody(form), nationalID: form.nationalID.trim() };
}

function blankForm(advisorStaffID: string): StudentFormValue {
  return {
    nameEn: '', nameAr: '', nationalID: '', mobile: '', departmentID: '', level: 'Freshman', advisorStaffID,
    guardianName: '', guardianOccupation: '', guardianMobile: '', city: '', certificateType: '', schoolName: '', graduationYear: '', previousScore: '',
  };
}

const GUARDIAN_FIELDS: readonly { key: Key; label: string; type: 'text' | 'number' }[] = [
  { key: 'guardianName', label: 'Guardian name', type: 'text' },
  { key: 'guardianOccupation', label: 'Guardian occupation (optional)', type: 'text' },
  { key: 'guardianMobile', label: 'Guardian mobile', type: 'text' },
  { key: 'city', label: 'City', type: 'text' },
  { key: 'certificateType', label: 'Certificate type', type: 'text' },
  { key: 'schoolName', label: 'School name', type: 'text' },
  { key: 'graduationYear', label: 'Graduation year', type: 'number' },
  { key: 'previousScore', label: 'Previous score', type: 'number' },
];

const PLACED_KEYS: readonly string[] = Object.keys(blankForm(''));

const STUDENT_RULES: Partial<Record<Key, ContactRule>> = {
  nameEn: ContactRule.NameEn,
  nameAr: ContactRule.NameAr,
  mobile: ContactRule.Mobile,
  guardianMobile: ContactRule.Mobile,
  city: ContactRule.City,
};

export function previousScoreError(value: string, adding: boolean): string | undefined {
  if (value.trim() === '') return undefined;
  const score = Number(value);
  if (Number.isNaN(score) || score < 0 || score > 100) return PREVIOUS_SCORE_RANGE_MESSAGE;
  if (adding && score < PREVIOUS_SCORE_MINIMUM) return PREVIOUS_SCORE_MIN_MESSAGE;
  return undefined;
}

const text = (value: string | number | null | undefined) => (value === null || value === undefined ? '' : String(value));

@Component({
  selector: 'app-student-form-dialog',
  imports: [Modal, Field, LucideSave, LucideLockKeyhole],
  templateUrl: './student-form-dialog.html',
  styles: ':host { display: contents; }',
})
export class StudentFormDialog implements OnInit {
  private readonly service = inject(CollegeAdminService);
  private readonly permissions = inject(PermissionsService);

  readonly record = input<CollegeStudentRecord | null>(null);
  readonly departments = input.required<readonly CollegeDepartmentOption[]>();
  readonly instructors = input.required<readonly InstructorLookup[]>();
  readonly closed = output<void>();
  readonly updated = output<CollegeStudentRecord>();
  readonly created = output<Created<CollegeStudentRecord>>();

  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly guardianFields = GUARDIAN_FIELDS;
  protected readonly generalDivision = GENERAL_DIVISION;
  protected readonly form = signal<StudentFormValue>(blankForm(''));
  protected readonly error = signal('');
  protected readonly fieldErrors = signal<Partial<Record<string, string>>>({});
  protected readonly saving = signal(false);

  protected readonly editing = computed(() => this.record() !== null);
  protected readonly departmentRequired = computed(() => !isGeneralDivisionLevel(this.form().level));
  protected readonly departmentLocked = computed(() => !this.departmentRequired());
  protected readonly generalDivisionHint = GENERAL_DIVISION_DEPARTMENT_MESSAGE;
  protected readonly departmentOptions = computed(() => {
    const current = this.record()?.departmentID ?? null;
    return this.departments().filter((dept) => dept.status === 'Active' || dept.departmentID === current);
  });
  protected readonly departmentMissing = computed(() => this.departmentRequired() && !this.form().departmentID);
  protected readonly advisors = computed(() => {
    const department = idOrNull(this.form().departmentID);
    return this.instructors().filter((item) => department === null || item.departmentID === department);
  });

  ngOnInit(): void {
    const record = this.record();
    const first = this.instructors()[0];
    this.form.set(record ? this.formOf(record) : blankForm(first ? String(first.staffID) : ''));
  }

  private formOf(record: CollegeStudentRecord): StudentFormValue {
    return {
      nameEn: record.nameEn, nameAr: record.nameAr, nationalID: '', mobile: record.mobile,
      departmentID: isGeneralDivisionLevel(record.level) ? '' : text(record.departmentID), level: record.level,
      advisorStaffID: text(record.advisorStaffID), guardianName: record.guardianName, guardianOccupation: text(record.guardianOccupation),
      guardianMobile: record.guardianMobile, city: record.city, certificateType: record.certificateType, schoolName: record.schoolName,
      graduationYear: text(record.graduationYear), previousScore: text(record.previousScore),
    };
  }

  protected set(key: Key, value: string): void {
    this.form.update((form) => ({ ...form, [key]: value }));
    if (this.fieldErrors()[key]) this.fieldErrors.update((errors) => ({ ...errors, [key]: undefined }));
  }

  protected setDepartment(value: string): void {
    const first = value ? this.instructors().find((item) => item.departmentID === Number(value)) : undefined;
    this.form.update((form) => ({ ...form, departmentID: value, advisorStaffID: value ? (first ? String(first.staffID) : '') : form.advisorStaffID }));
    this.error.set(this.departmentMissing() ? DEPARTMENT_MESSAGE : '');
  }

  protected setLevel(value: string): void {
    const level = value as AcademicLevel;
    this.form.update((form) => ({ ...form, level, departmentID: isGeneralDivisionLevel(level) || isGeneralDivisionLevel(form.level) ? '' : form.departmentID }));
    this.error.set(this.departmentMissing() ? DEPARTMENT_MESSAGE : '');
  }

  protected save(): void {
    if (this.saving()) return;
    const form = this.form();
    if (!form.nameEn.trim()) {
      this.error.set(STUDENT_REQUIRED_MESSAGE);
      return;
    }
    const errors: Partial<Record<string, string>> = ruleErrors(form, STUDENT_RULES);
    if (!this.editing() && startsWithTitle(form.nameEn)) errors['nameEn'] = NAME_TITLE_MESSAGE;
    const score = previousScoreError(form.previousScore, !this.editing());
    if (score) errors['previousScore'] = score;
    if (Object.keys(errors).length) {
      this.error.set('');
      this.fieldErrors.set(errors);
      return;
    }
    if (this.departmentMissing()) {
      this.error.set(DEPARTMENT_MESSAGE);
      return;
    }
    this.error.set('');
    this.fieldErrors.set({});
    this.saving.set(true);
    const record = this.record();
    const fail = (error: unknown) => {
      this.saving.set(false);
      if (isApiError(error) && error.fieldErrors && Object.keys(error.fieldErrors).length && (error.status === 400 || error.status === 409)) {
        const { fields, notice } = splitFieldErrors(error.fieldErrors, PLACED_KEYS);
        this.fieldErrors.set(fields);
        this.error.set(notice);
      } else {
        const advisorSent = record ? text(record.advisorStaffID) !== form.advisorStaffID : !!form.advisorStaffID;
        const key = advisorSent ? refusedPermission(['college.manageStudents', 'college.assignAdvisors'], (item) => this.permissions.can(item)) : 'college.manageStudents';
        this.error.set(writeError(withPermissionSentence(error, key), STUDENT_SAVE_ERROR));
      }
    };
    if (record) {
      this.service.updateStudent(record.studentID, studentUpdateBody(form)).subscribe({ next: (answer) => { this.saving.set(false); this.updated.emit(answer); }, error: fail });
    } else {
      this.service.createStudent(studentCreateBody(form)).subscribe({ next: (answer) => { this.saving.set(false); this.created.emit(answer); }, error: fail });
    }
  }
}
