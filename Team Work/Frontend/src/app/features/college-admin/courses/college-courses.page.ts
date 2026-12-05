import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight } from '@lucide/angular';
import { CollegeCourseSummary, GENERAL_COURSES_CODE } from '../../../models';
import { EMPTY_VALUE } from '../../../shared/format/portal-format';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import { loadError } from '../college-format';

export const COURSES_SUMMARY_LOAD_ERROR = 'Cannot load the courses. Try again in a moment.';

@Component({
  selector: 'app-college-courses-page',
  imports: [PageHeading, StatusPill, LucideArrowRight, LucideAlertTriangle],
  templateUrl: './college-courses.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeCoursesPage {
  private readonly service = inject(CollegeAdminService);
  private readonly router = inject(Router);

  protected readonly collegeName = injectCollegeName();
  protected readonly generalCode = GENERAL_COURSES_CODE;
  protected readonly summary = signal<CollegeCourseSummary | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);

  protected readonly eyebrow = computed(() => [this.collegeName(), 'Catalogue'].filter(Boolean).join(' · '));
  protected readonly departments = computed(() => (this.summary()?.departments ?? []).map((dept) => ({ ...dept, head: `Head: ${dept.headName ?? EMPTY_VALUE}` })));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.courseSummary().subscribe({
      next: (summary) => {
        this.loading.set(false);
        this.summary.set(summary);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, COURSES_SUMMARY_LOAD_ERROR));
      },
    });
  }

  protected open(scope: string | number): void {
    void this.router.navigateByUrl(`/admin/college/courses/${scope}`);
  }
}
