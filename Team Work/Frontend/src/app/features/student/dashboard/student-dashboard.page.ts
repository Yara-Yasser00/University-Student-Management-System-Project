import { instructorInitials } from '../../../layout/display-name';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  LucideAlertTriangle,
  LucideAward,
  LucideBookMarked,
  LucideCalendarDays,
  LucideCheck,
  LucideClipboardCheck,
  LucideClock3,
  LucideFileText,
  LucideGraduationCap,
} from '@lucide/angular';
import { CLOCK } from '../../../core/clock';
import { StudentDashboard } from '../../../models';
import { AnimatedValue } from '../../../shared/animated-value/animated-value';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { HeroBanner } from '../../../shared/hero-banner/hero-banner';
import { fixedText, hasNumber, percentText } from '../../../shared/format/portal-format';
import { StudentService } from '../student.service';
import {
  activityTime,
  attendanceNote,
  barWidth,
  classDetail,
  collegeImages,
  creditsRemaining,
  dateLine,
  dayName,
  degreePercent,
  departmentLabel,
  firstName,
  gpaNote,
  greeting,
  heroClass,
  shortDate,
  shortTime,
  weekdayName,
} from '../student-format';

export const DASHBOARD_LOAD_ERROR = 'Cannot load the dashboard. Try again in a moment.';

export const ACTIVITY_ROWS = 3;

const RING_RADIUS = 58;
export const RING_DELAY_MS = 250;

@Component({
  selector: 'app-student-dashboard-page',
  imports: [
    HeroBanner,
    AnimatedValue,
    EmptyState,
    LucideAward,
    LucideClipboardCheck,
    LucideBookMarked,
    LucideClock3,
    LucideCalendarDays,
    LucideGraduationCap,
    LucideCheck,
    LucideFileText,
    LucideAlertTriangle,
  ],
  templateUrl: './student-dashboard.page.html',
  styles: ':host { display: contents; }',
})
export class StudentDashboardPage {
  private readonly service = inject(StudentService);
  private readonly router = inject(Router);
  private readonly now = inject(CLOCK);

  protected readonly data = signal<StudentDashboard | null>(null);
  protected readonly error = signal('');
  protected readonly ring = signal(0);
  protected readonly circumference = 2 * Math.PI * RING_RADIUS;

  protected readonly icons = { calendar: LucideCalendarDays, file: LucideFileText };

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    const today = this.now();
    const { metrics, student } = data;
    const images = collegeImages(student.collegeCode);
    const remaining = creditsRemaining(metrics.creditsEarned, metrics.graduationCredits);
    return {
      photo: images.photo,
      logo: images.logo,
      kicker: dateLine(today, data.term.academicYear, data.term.termName),
      title: `${greeting(today)}, ${firstName(student.nameEn)}`,
      subtitle: `${student.level} · ${departmentLabel(student.departmentName)} · ${student.collegeNameEn}`,
      hero: heroClass(data.today, data.nextClass),
      weekday: weekdayName(today),
      gpa: fixedText(metrics.cumulativeGPA, 2),
      hasGpa: hasNumber(metrics.cumulativeGPA),
      gpaNote: hasNumber(metrics.cumulativeGPA) ? gpaNote(metrics.gpaChange) : '',
      gpaBar: hasNumber(metrics.cumulativeGPA) ? barWidth(metrics.cumulativeGPA, 4) : 0,
      attendance: percentText(metrics.attendancePercent),
      attendanceNote: hasNumber(metrics.attendancePercent) ? attendanceNote(metrics.registeredCourses) : '',
      attendanceBar: hasNumber(metrics.attendancePercent) ? barWidth(metrics.attendancePercent, 100) : 0,
      credits: String(Math.round(metrics.creditsEarned)),
      graduationCredits: Math.round(metrics.graduationCredits),
      creditsNote: `${remaining} credits to graduation`,
      creditsBar: barWidth(metrics.creditsEarned, metrics.graduationCredits),
      exam: metrics.nextExam ? shortDate(metrics.nextExam.examDate) : 'None',
      examNote: metrics.nextExam ? `${metrics.nextExam.courseName} · ${metrics.nextExam.roomCode}` : 'No published exam yet',
      today: data.today.map((item) => ({ ...item, start: shortTime(item.startTime), end: shortTime(item.endTime), detail: classDetail(item) })),
      next: data.nextClass
        ? {
            ...data.nextClass,
            range: `${shortTime(data.nextClass.startTime)}–${shortTime(data.nextClass.endTime)}`,
            tag: data.nextClass.isTomorrow ? 'Tomorrow' : dayName(data.nextClass.day),
            detail: classDetail(data.nextClass),
          }
        : null,
      percent: degreePercent(metrics.creditsEarned, metrics.graduationCredits),
      earned: Math.round(metrics.creditsEarned),
      remaining,
      advisor: data.advisor ? { ...data.advisor, initials: instructorInitials(data.advisor.name) } : null,
      activity: data.activity.slice(0, ACTIVITY_ROWS).map((item) => ({ ...item, time: activityTime(item.occurredAt, today) })),
    };
  });

  protected readonly ringOffset = computed(() => this.circumference * (1 - this.ring() / 100));

  private ringTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.ringTimer));
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.service.dashboard().subscribe({
      next: (data) => {
        this.data.set(data);
        this.ring.set(0);
        clearTimeout(this.ringTimer);
        const percent = degreePercent(data.metrics.creditsEarned, data.metrics.graduationCredits);
        this.ringTimer = setTimeout(() => this.ring.set(percent), RING_DELAY_MS);
      },
      error: () => this.error.set(DASHBOARD_LOAD_ERROR),
    });
  }

  protected openSchedule(): void {
    void this.router.navigateByUrl('/student/schedule');
  }
}
