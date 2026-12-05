import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideAward, LucideBookOpen, LucideCalendarDays, LucideSearch, LucideUsers } from '@lucide/angular';
import { isApiError } from '../../../../core/api/api-error';
import { InstructorCourseDetails } from '../../../../models';
import { EmptyState } from '../../../../shared/empty-state/empty-state';
import { EMPTY_VALUE, departmentLabel, shortTime } from '../../../../shared/format/portal-format';
import { MetricCard } from '../../../../shared/metric-card/metric-card';
import { PageHeading, PageHeadingAction } from '../../../../shared/page-heading/page-heading';
import { DeprivedTag } from '../../../../shared/deprived-tag/deprived-tag';
import { PersonCell } from '../../../../shared/person-cell/person-cell';
import { attendancePill, gpaText } from '../../advising/advising-format';
import { InstructorService } from '../../instructor.service';
import { allGroupsText, filterRoster, formatSlot, studentGroup } from '../teaching-format';

export const COURSE_LOAD_ERROR = 'Cannot load this course. Try again in a moment.';
export const NO_STUDENTS_TEXT = 'No students are enrolled in this course yet.';
export const NO_MATCH_TEXT = 'No students match your search.';

@Component({
  selector: 'app-instructor-course-details-page',
  imports: [PageHeading, PageHeadingAction, MetricCard, PersonCell, EmptyState, DeprivedTag, LucideArrowLeft, LucideSearch, LucideAlertTriangle],
  templateUrl: './instructor-course-details.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorCourseDetailsPage {
  private readonly service = inject(InstructorService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly icons = { book: LucideBookOpen, award: LucideAward, calendar: LucideCalendarDays, users: LucideUsers };
  protected readonly noStudentsText = NO_STUDENTS_TEXT;
  protected readonly noMatchText = NO_MATCH_TEXT;

  protected readonly data = signal<InstructorCourseDetails | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);
  protected readonly query = signal('');
  protected readonly group = signal('all');

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    const { course, lecture, groupType } = data;
    const department = course.departmentName;
    const students = filterRoster(data.students, this.group(), this.query());
    return {
      eyebrow: `My courses · ${course.courseCode}`,
      description: department ? `${course.level} · ${department}` : course.level,
      metrics: [
        { label: 'Course code', value: course.courseCode, detail: department ?? EMPTY_VALUE, icon: this.icons.book, tone: 'teal' as const },
        { label: 'Credit hours', value: String(course.creditHours), detail: `${course.level} level`, icon: this.icons.award, tone: 'gold' as const },
        { label: 'Lecture', value: `${lecture.day} ${shortTime(lecture.startTime)}`, detail: `Until ${shortTime(lecture.endTime)} · ${lecture.roomCode}`, icon: this.icons.calendar, tone: 'coral' as const },
        { label: 'Enrolled', value: String(data.enrolledCount), detail: 'Registered students', icon: this.icons.users, tone: 'navy' as const },
      ],
      meetingsTitle: groupType ? `Lecture and ${groupType.toLowerCase()} groups` : 'Lecture',
      meetings: [
        { name: 'Lecture', time: formatSlot(lecture), roomCode: lecture.roomCode, taughtBy: lecture.instructorName, students: data.enrolledCount },
        ...data.groups.map((item) => ({ name: `${groupType} ${item.groupNumber}`, time: formatSlot(item), roomCode: item.roomCode, taughtBy: item.assistantName, students: item.studentCount })),
      ],
      groupType,
      groupColumn: groupType ?? 'Group',
      allGroups: groupType ? allGroupsText(groupType) : '',
      groupOptions: data.groups.map((item) => ({ value: String(item.groupNumber), label: `${groupType} ${item.groupNumber}` })),
      count: `${students.length} of ${data.students.length}`,
      total: data.students.length,
      rows: students.map((item) => ({
        ...item,
        department: departmentLabel(item.departmentName),
        group: studentGroup(groupType, item.groupNumber),
        gpa: gpaText(item.cumulativeGPA),
        attendance: attendancePill(item.attendancePercent, item.attendanceStatus),
      })),
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.data.set(null);
      this.query.set('');
      this.group.set('all');
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.course(this.id).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isApiError(error) && error.status === 404) this.notFound.set(true);
        else this.error.set(COURSE_LOAD_ERROR);
      },
    });
  }

  protected back(): void {
    void this.router.navigateByUrl('/instructor/courses');
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected selectGroup(event: Event): void {
    this.group.set((event.target as HTMLSelectElement).value);
  }
}
