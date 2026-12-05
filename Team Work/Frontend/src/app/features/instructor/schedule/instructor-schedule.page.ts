import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCalendarDays } from '@lucide/angular';
import { InstructorScheduleView, academicRankLabel, termLabel } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { shortTime } from '../../../shared/format/portal-format';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { TIMETABLE_DAYS, Timetable, TimetableEvent } from '../../../shared/timetable/timetable';
import { dayName } from '../../student/student-format';
import { levelChipClass, lectureRows, sortLectures } from '../courses/teaching-format';
import { InstructorService } from '../instructor.service';
import { lectureCount } from '../instructor-format';

export const SCHEDULE_LOAD_ERROR = 'Cannot load your schedule. Try again in a moment.';
export const NO_LECTURES_TEXT = 'You have no lectures this term.';

export type InstructorScheduleMode = 'Grid View' | 'List View';

@Component({
  selector: 'app-instructor-schedule-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, Timetable, EmptyState, LucideAlertTriangle],
  templateUrl: './instructor-schedule.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorSchedulePage {
  private readonly service = inject(InstructorService);

  protected readonly modes: readonly InstructorScheduleMode[] = ['Grid View', 'List View'];
  protected readonly days = TIMETABLE_DAYS;
  protected readonly calendarIcon = LucideCalendarDays;
  protected readonly noLecturesText = NO_LECTURES_TEXT;

  protected readonly data = signal<InstructorScheduleView | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  protected readonly mode = signal<InstructorScheduleMode>('Grid View');

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    const term = termLabel(data.term);
    const sorted = sortLectures(data.lectures);
    const events: TimetableEvent[] = sorted.map((item) => ({
      courseCode: item.courseCode,
      courseName: item.courseName,
      type: 'Lecture',
      day: dayName(item.day),
      start: shortTime(item.startTime),
      end: shortTime(item.endTime),
      instructor: data.instructor.nameEn,
      room: item.roomCode,
      level: item.level,
    }));
    return {
      eyebrow: `${term} · Lectures only`,
      term,
      info: [
        ['Instructor', data.instructor.nameEn],
        ['Instructor ID', data.instructor.loginID],
        ['Department', data.instructor.departmentName],
        ['Academic Rank', academicRankLabel(data.instructor.academicRank)],
      ] as [string, string][],
      events,
      note: `${lectureCount(sorted.length)} per week`,
      rows: lectureRows(sorted).map((row) => ({ ...row, chip: levelChipClass(row.lecture.level) })),
      empty: sorted.length === 0,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.schedule().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set(SCHEDULE_LOAD_ERROR);
      },
    });
  }

  protected modeTestId(mode: InstructorScheduleMode): string {
    return `button-schedule-${mode.toLowerCase().replace(' ', '-')}`;
  }
}
