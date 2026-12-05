import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight, LucideBookOpen, LucideIcon, LucideBuilding2, LucideClipboardList, LucideGraduationCap, LucideLayers, LucideUsers } from '@lucide/angular';
import { CollegeDashboard, termLabel } from '../../../models';
import { BarRow, Bars } from '../../../shared/bars/bars';
import { GENERAL_DIVISION, collegeImages, departmentLabel, groupedText } from '../../../shared/format/portal-format';
import { HeroBanner } from '../../../shared/hero-banner/hero-banner';
import { MetricCard, MetricTone } from '../../../shared/metric-card/metric-card';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { ATTENTION_ROUTE, countText, loadError, registrationSentence } from '../college-format';

export const COLLEGE_DASHBOARD_LOAD_ERROR = 'Cannot load the dashboard. Try again in a moment.';

@Component({
  selector: 'app-college-dashboard-page',
  imports: [HeroBanner, MetricCard, Bars, StatusPill, LucideAlertTriangle, LucideArrowRight, LucideClipboardList, LucideLayers],
  templateUrl: './college-dashboard.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeDashboardPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);

  protected readonly data = signal<CollegeDashboard | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);

  protected readonly view = computed(() => {
    const d = this.data();
    if (!d) return null;
    const images = collegeImages(d.college.collegeCode);
    const signedIn = `Signed in as ${d.admin.nameEn} · College Administrator`;
    const metric = (label: string, value: number, detail: string, icon: LucideIcon, tone: MetricTone) => ({ label, value: groupedText(value), detail, icon, tone });
    const levelMax = Math.max(1, ...d.studentsByLevel.map((row) => row.count));
    const departmentRows: BarRow[] = d.studentsByDepartment.map((row) => ({ label: row.departmentID === null ? GENERAL_DIVISION : departmentLabel(row.departmentName), value: row.count }));
    const sentence = registrationSentence(d.registration);
    return {
      photo: images.photo,
      logo: images.logo,
      kicker: `College Dashboard · ${termLabel(d.term)}`,
      title: d.college.nameEn,
      subtitle: d.college.deanName ? `Dean: ${d.college.deanName} · ${signedIn}` : signedIn,
      registration: { status: d.registration.status, sentence },
      metrics: [
        metric('Students', d.metrics.students, 'Across 4 levels', LucideUsers, 'teal'),
        metric('Instructors', d.metrics.instructors, 'Teaching this term', LucideGraduationCap, 'gold'),
        metric('Courses', d.metrics.courses, `${groupedText(d.metrics.offeredCourses)} offered this term`, LucideBookOpen, 'coral'),
        metric('Departments', d.metrics.departments, 'Active departments', LucideBuilding2, 'navy'),
      ],
      levels: d.studentsByLevel.map((row) => ({ ...row, countText: groupedText(row.count), height: (row.count / levelMax) * 100, credits: `${row.minCredits}+ credits` })),
      departmentRows,
      departmentMax: Math.max(1, ...departmentRows.map((row) => row.value)),
      totalLine: `${GENERAL_DIVISION} (Freshman and Sophomore) + departments (Junior and Senior) = ${groupedText(d.metrics.students)} students`,
      attention: d.needsAttention.map((row) => ({
        type: row.type,
        route: ATTENTION_ROUTE[row.type],
        isRegistration: row.type === 'RegistrationStatus',
        count: row.count ?? 0,
        message: row.type === 'RegistrationStatus' ? `Registration · ${sentence}` : row.message,
      })),
      success: d.successRate
        ? { ...d.successRate, background: `conic-gradient(hsl(150 42% 38%) ${d.successRate.percent}%, hsl(var(--destructive) / .75) ${d.successRate.percent}% 100%)`, basis: `Based on ${countText(d.successRate.courseCount, 'course')} with approved results` }
        : null,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.dashboard().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, COLLEGE_DASHBOARD_LOAD_ERROR));
      },
    });
  }

  protected open(route: string): void {
    void this.router.navigateByUrl(route);
  }
}
