import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideCalendarClock, LucidePencil } from '@lucide/angular';
import { CollegeCourseRecord, CollegeCourseRow, CollegeDepartmentOption, GENERAL_COURSES_CODE } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { percentText } from '../../../shared/format/portal-format';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { Ring } from '../../../shared/ring/ring';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { injectTermLabel } from '../college-context';
import { courseRefText, courseTypeText, isNotFound, lectureSlot, loadError, meetingText, offeredToText } from '../college-format';
import { CourseFormDialog } from './course-form-dialog';

export const COURSE_RECORD_LOAD_ERROR = 'Cannot load this course. Try again in a moment.';
export const LAST_TERM_NOTE = 'Based on Second Term 2025/2026 results';
export const NO_RESULTS_NOTE = 'No published results yet';

export function courseRowFrom(record: CollegeCourseRecord): CollegeCourseRow {
  return {
    courseID: record.courseID,
    code: record.code,
    name: record.name,
    level: record.level,
    creditHours: record.creditHours,
    activityType: record.activityType,
    prerequisite: record.prerequisite,
    departments: record.departments.map(({ departmentID, code }) => ({ departmentID, code })),
    isShared: record.departments.length > 1,
    status: record.status,
  };
}

@Component({
  selector: 'app-college-course-record-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, StatusPill, Ring, EmptyState, CourseFormDialog, LucideArrowLeft, LucidePencil, LucideAlertTriangle],
  templateUrl: './college-course-record.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeCourseRecordPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private scopeKey = '';
  private courseKey = '';

  protected readonly term = injectTermLabel();
  protected readonly calendarIcon = LucideCalendarClock;
  protected readonly lastTermNote = LAST_TERM_NOTE;
  protected readonly noResultsNote = NO_RESULTS_NOTE;
  protected readonly record = signal<CollegeCourseRecord | null>(null);
  protected readonly departments = signal<CollegeDepartmentOption[]>([]);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);
  protected readonly editing = signal(false);

  protected readonly view = computed(() => {
    const r = this.record();
    if (!r) return null;
    const general = this.scopeKey === GENERAL_COURSES_CODE;
    const dept = general ? null : r.departments.find((item) => String(item.departmentID) === this.scopeKey);
    if (!general && !dept) return null;
    const scopeCode = dept ? dept.code : 'General';
    const offeredTo = offeredToText(r.departments.map((item) => item.name));
    const type = courseTypeText(r.activityType);
    const offer = r.thisTerm;
    return {
      eyebrow: `Courses · ${scopeCode} · ${r.level}`,
      title: `${r.code} · ${r.name}`,
      description: `Offered to: ${offeredTo}`,
      back: `Back to ${dept ? dept.code : 'general'} courses`,
      scopeName: dept ? dept.name : 'General Courses',
      departmentID: dept ? dept.departmentID : null,
      fields: [
        ['Offered to', offeredTo],
        ['Level', r.level],
        ['Credit Hours', String(r.creditHours)],
        ['Type', type],
        ['Prerequisite', courseRefText(r.prerequisite)],
        ['Status', r.status],
      ] as [string, string][],
      meetings: offer
        ? [
            { key: 'lecture', meeting: meetingText(null), taughtBy: offer.instructorName, time: lectureSlot(offer.lecture.day, offer.lecture.startTime, offer.lecture.endTime), room: offer.lecture.roomCode },
            ...offer.groups.map((group) => ({ key: `${group.groupType}-${group.groupNumber}`, meeting: meetingText(group), taughtBy: group.taName, time: lectureSlot(group.day, group.startTime, group.endTime), room: group.roomCode })),
          ]
        : null,
      enrolled: r.enrolledCount,
      rate: r.lastTermSuccessRate,
      rateText: percentText(r.lastTermSuccessRate),
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.scopeKey = params.get('department') ?? '';
      this.courseKey = params.get('course') ?? '';
      this.editing.set(false);
      this.record.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.course(this.courseKey).subscribe({
      next: (record) => {
        this.loading.set(false);
        this.record.set(record);
        if (!this.view()) this.notFound.set(true);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, COURSE_RECORD_LOAD_ERROR));
      },
    });
  }

  protected edit(): void {
    if (this.departments().length) {
      this.editing.set(true);
      return;
    }
    this.service.departments().subscribe({
      next: (departments) => {
        this.departments.set(departments);
        this.editing.set(true);
      },
      error: () => this.editing.set(true),
    });
  }

  protected backToCourses(): void {
    void this.router.navigateByUrl('/admin/college/courses');
  }

  protected backToScope(): void {
    void this.router.navigateByUrl(`/admin/college/courses/${this.scopeKey}`);
  }

  protected onSaved(): void {
    this.editing.set(false);
    this.load();
  }

  protected readonly editRow = computed(() => {
    const r = this.record();
    return r ? courseRowFrom(r) : null;
  });
}
