import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideFileText, LucideGraduationCap } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { AdviseeRecord, termLabel } from '../../../models';
import { ringBackground } from '../../../shared/format/attendance-tone';
import { EMPTY_VALUE, departmentLabel, fixedText, percentText } from '../../../shared/format/portal-format';
import { DeprivedTag } from '../../../shared/deprived-tag/deprived-tag';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { letterResultClass, passedLabel } from '../../../shared/format/grading-format';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StatCard } from '../../../shared/stat-card/stat-card';
import { InstructorService } from '../instructor.service';
import { attendanceCardTone, attendancePill, gpaText, groupLabel } from '../advising/advising-format';
import { AdviseeFormReview } from './advisee-form-review';

export const ADVISEE_LOAD_ERROR = 'Cannot load this advisee. Try again in a moment.';
const PROGRESS_RING_COLOR = 'hsl(var(--primary))';

@Component({
  selector: 'app-instructor-advisee-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, StatCard, EmptyState, DeprivedTag, AdviseeFormReview, LucideArrowLeft, LucideFileText, LucideGraduationCap, LucideAlertTriangle],
  templateUrl: './instructor-advisee.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorAdviseePage {
  private readonly service = inject(InstructorService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly icons = { alert: LucideAlertTriangle, graduation: LucideGraduationCap };
  protected readonly letterClass = letterResultClass;
  protected readonly passedText = passedLabel;

  protected readonly record = signal<AdviseeRecord | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);
  protected readonly showForm = signal(false);

  protected readonly view = computed(() => {
    const data = this.record();
    if (!data) return null;
    const { student, progress, registration, attendance } = data;
    const term = termLabel(data.term);
    const attendanceValue = percentText(attendance.percent);
    return {
      eyebrow: `Academic advising · ${student.level}`,
      term,
      info: [
        ['Student ID', student.loginID],
        ['Level', student.level],
        ['Department', departmentLabel(student.departmentName)],
        ['College', student.collegeNameEn],
        ['Status', student.academicStatus],
      ] as [string, string][],
      ring: ringBackground(progress.percent, PROGRESS_RING_COLOR),
      percent: progress.percent,
      credits: `${progress.earnedHours} / ${progress.requiredHours} credits`,
      cards: [
        { label: 'Cumulative GPA', value: gpaText(data.cumulativeGPA), hint: data.cumulativeGPA === null ? 'No published results yet' : 'Out of 4.00', tone: 'present' as const },
        {
          label: 'Registered hours',
          value: registration.totalRegisteredHours,
          hint: registration.registered ? `This term · max ${registration.allowedHours}` : 'Not registered yet',
          tone: 'total' as const,
        },
        { label: 'Attendance', value: attendanceValue, hint: 'All current courses', tone: attendanceCardTone(attendance.status) },
        {
          label: 'Courses',
          value: registration.registered ? data.currentCourses.length : 0,
          hint: registration.registered ? 'Current term' : 'Not registered yet',
          tone: 'muted' as const,
        },
      ],
      registered: registration.registered,
      notRegisteredText: `This student has not saved a course registration for ${term}.`,
      courses: data.currentCourses.map((course) => ({
        ...course,
        group: groupLabel(course.groupType, course.groupNumber),
        attendance: attendancePill(course.attendancePercent, course.attendanceStatus),
      })),
      terms: data.previousTerms.map((item) => ({
        title: `${item.termName} Term ${item.academicYear}`,
        courses: item.courses,
        gpa: fixedText(item.semesterGPA),
      })),
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.showForm.set(false);
      this.record.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.advisee(this.id).subscribe({
      next: (record) => {
        this.record.set(record);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isApiError(error) && error.status === 404) this.notFound.set(true);
        else this.error.set(isApiError(error) && error.status === 403 && error.message ? (permissionSentence(error, 'instructor.viewAdvisees') ?? error.message) : ADVISEE_LOAD_ERROR);
      },
    });
  }

  protected back(): void {
    void this.router.navigateByUrl('/instructor/advising');
  }

  protected toggleForm(): void {
    this.showForm.update((value) => !value);
  }
}
