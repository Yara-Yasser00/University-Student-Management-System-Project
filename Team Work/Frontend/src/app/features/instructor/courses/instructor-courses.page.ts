import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight, LucideBookOpen } from '@lucide/angular';
import { InstructorCourseList, termLabel } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { EMPTY_VALUE, percentText } from '../../../shared/format/portal-format';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { InstructorService } from '../instructor.service';
import { formatSlot, groupCountText } from './teaching-format';

export const COURSES_LOAD_ERROR = 'Cannot load your courses. Try again in a moment.';
export const NO_COURSES_TEXT = 'You have no lectures this term.';

export const codeTestId = (code: string) => code.replace(' ', '-');

@Component({
  selector: 'app-instructor-courses-page',
  imports: [PageHeading, EmptyState, LucideArrowRight, LucideAlertTriangle],
  templateUrl: './instructor-courses.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorCoursesPage {
  private readonly service = inject(InstructorService);
  private readonly router = inject(Router);

  protected readonly bookIcon = LucideBookOpen;
  protected readonly noCoursesText = NO_COURSES_TEXT;
  protected readonly data = signal<InstructorCourseList | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    return {
      eyebrow: `${termLabel(data.term)} · Teaching load`,
      cards: data.courses.map((course) => ({
        ...course,
        testId: codeTestId(course.courseCode),
        attendance: percentText(course.attendancePercent),
        lectureText: `${formatSlot(course.lecture)} · ${course.lecture.roomCode}`,
        groupsLabel: course.groupType && course.groupCount > 0 ? `${course.groupType}s` : null,
        groupsText: `${groupCountText(course.groupCount)} · ${course.assistantName ?? EMPTY_VALUE}`,
      })),
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.courses().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(COURSES_LOAD_ERROR);
      },
    });
  }

  protected open(offeringID: number): void {
    void this.router.navigate(['/instructor/courses', offeringID]);
  }
}
