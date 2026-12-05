import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight, LucideBookOpen, LucideGraduationCap, LucideIcon, LucideLandmark, LucideUsers } from '@lucide/angular';
import { UniversityDashboard, termLabel } from '../../../models';
import { HeroBanner } from '../../../shared/hero-banner/hero-banner';
import { MetricCard, MetricTone } from '../../../shared/metric-card/metric-card';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { loadError } from '../../college-admin/college-format';
import { UniversityAdminService } from '../university-admin.service';
import { attentionRoute, formatCount, universityCollegeImages } from '../university-format';

export const UNIVERSITY_DASHBOARD_LOAD_ERROR = 'Cannot load the dashboard. Try again in a moment.';

@Component({
  selector: 'app-university-dashboard-page',
  imports: [HeroBanner, MetricCard, StatusPill, LucideAlertTriangle, LucideArrowRight],
  templateUrl: './university-dashboard.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityDashboardPage {
  private readonly service = inject(UniversityAdminService);
  private readonly router = inject(Router);

  protected readonly data = signal<UniversityDashboard | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);

  protected readonly view = computed(() => {
    const d = this.data();
    if (!d) return null;
    const metric = (label: string, value: number, detail: string, icon: LucideIcon, tone: MetricTone) => ({ label, value: formatCount(value), detail, icon, tone });
    return {
      kicker: `University Dashboard · ${termLabel(d.term)}`,
      adminName: d.admin.nameEn,
      metrics: [
        metric('Colleges', d.totals.colleges, `${formatCount(d.totals.activeColleges)} active`, LucideLandmark, 'teal'),
        metric('Students', d.totals.students, 'Across all colleges', LucideUsers, 'gold'),
        metric('Instructors', d.totals.instructors, 'Active teaching staff', LucideGraduationCap, 'coral'),
        metric('Courses', d.totals.courses, 'In college catalogues', LucideBookOpen, 'navy'),
      ],
      cards: d.colleges.map((college) => {
        const images = universityCollegeImages(college.collegeCode);
        return {
          ...college,
          photoUrl: `url('${images.photo}')`,
          logo: images.logo,
          studentsText: formatCount(college.students),
          instructorsText: formatCount(college.instructors),
          departmentsText: formatCount(college.departments),
        };
      }),
      attention: d.needsAttention.map((row, index) => ({
        key: `${row.type}-${row.collegeCode ?? index}`,
        type: row.type,
        count: row.count === null ? '!' : String(row.count),
        message: row.message,
        route: attentionRoute(row.type, row.collegeCode),
      })),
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
        this.error.set(loadError(error, UNIVERSITY_DASHBOARD_LOAD_ERROR));
      },
    });
  }

  protected open(route: string): void {
    void this.router.navigateByUrl(route);
  }

  protected openCollege(collegeCode: string): void {
    this.open(`/admin/system/colleges/${encodeURIComponent(collegeCode)}`);
  }
}
