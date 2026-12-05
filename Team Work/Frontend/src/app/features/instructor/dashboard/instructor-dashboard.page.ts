import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight, LucideAward, LucideBookOpen, LucideCalendarClock, LucideCalendarDays, LucideClock3, LucideUsers } from '@lucide/angular';
import { CLOCK } from '../../../core/clock';
import { InstructorDashboard, academicRankLabel } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { collegeImages, dateLine, examDate, greeting, shortTime, weekdayName } from '../../../shared/format/portal-format';
import { HeroBanner } from '../../../shared/hero-banner/hero-banner';
import { MetricCard } from '../../../shared/metric-card/metric-card';
import { InstructorService } from '../instructor.service';
import { examEyebrow, greetingName, heroButton, lectureCopy, lectureCount, nextLectureCard, pulseRows } from '../instructor-format';

export const INSTRUCTOR_DASHBOARD_LOAD_ERROR = 'Cannot load the dashboard. Try again in a moment.';

@Component({
  selector: 'app-instructor-dashboard-page',
  imports: [HeroBanner, MetricCard, EmptyState, LucideUsers, LucideArrowRight, LucideCalendarClock, LucideAlertTriangle],
  templateUrl: './instructor-dashboard.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorDashboardPage {
  private readonly service = inject(InstructorService);
  private readonly router = inject(Router);
  private readonly now = inject(CLOCK);

  protected readonly data = signal<InstructorDashboard | null>(null);
  protected readonly error = signal('');

  protected readonly icons = { book: LucideBookOpen, users: LucideUsers, award: LucideAward, clock: LucideClock3, calendar: LucideCalendarDays, exams: LucideCalendarClock };

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    const today = this.now();
    const { instructor, metrics } = data;
    const images = collegeImages(instructor.collegeCode);
    const next = nextLectureCard(metrics.nextLecture);
    return {
      photo: images.photo,
      logo: images.logo,
      logoAlt: instructor.collegeNameEn,
      kicker: dateLine(today, data.term.academicYear, data.term.termName),
      title: `${greeting(today)}, ${greetingName(instructor.nameEn)}`,
      subtitle: `${academicRankLabel(instructor.academicRank)} · ${instructor.departmentName} · ${instructor.collegeNameEn}`,
      hero: heroButton(data.today),
      metrics: [
        { label: 'Active courses', value: String(metrics.activeCourses.length), detail: metrics.activeCourses.map((item) => item.courseCode).join(' · '), icon: this.icons.book, tone: 'teal' as const },
        { label: 'Advisees', value: String(metrics.adviseeCount), detail: `${metrics.followUpCount} need a follow-up`, icon: this.icons.users, tone: 'gold' as const },
        { label: 'Pending grades', value: String(metrics.pendingGradeEntries), detail: `Missing entries in ${metrics.pendingGradeCourses} courses`, icon: this.icons.award, tone: 'coral' as const },
        { label: 'Next lecture', value: next.value, detail: next.detail, icon: this.icons.clock, tone: 'navy' as const },
      ],
      todayTitle: `${weekdayName(today)} lectures`,
      todayPill: lectureCount(data.today.length),
      today: data.today.map((item) => ({ ...item, start: shortTime(item.startTime), end: shortTime(item.endTime), copy: lectureCopy(item) })),
      pulse: pulseRows(data.pulse),
      examEyebrow: examEyebrow(data.upcomingExams),
      exams: data.upcomingExams.map((exam) => ({ ...exam, date: examDate(exam.examDate), time: `${shortTime(exam.startTime)}–${shortTime(exam.endTime)}` })),
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.service.dashboard().subscribe({
      next: (data) => this.data.set(data),
      error: () => this.error.set(INSTRUCTOR_DASHBOARD_LOAD_ERROR),
    });
  }

  protected openAttendance(): void {
    void this.router.navigateByUrl('/instructor/attendance');
  }

  protected openAdvising(): void {
    void this.router.navigateByUrl('/instructor/advising');
  }
}
