import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideArrowRight, LucideHistory, LucideShieldCheck } from '@lucide/angular';
import { CollegeAdminRecord } from '../../../models';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { Ring } from '../../../shared/ring/ring';
import { isNotFound, loadError } from '../../college-admin/college-format';
import { UniversityAdminService } from '../university-admin.service';
import { activitySentence, activityTimeText, cairoDateText, formatCount, lastSignInText } from '../university-format';

export const ADMIN_RECORD_LOAD_ERROR = 'Cannot load the College Admin. Try again in a moment.';

@Component({
  selector: 'app-university-admin-record-page',
  imports: [PageHeading, PageHeadingAction, InfoStrip, Ring, LucideAlertTriangle, LucideArrowLeft, LucideArrowRight, LucideHistory, LucideShieldCheck],
  templateUrl: './university-admin-record.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityAdminRecordPage {
  private readonly service = inject(UniversityAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private id = '';

  protected readonly data = signal<CollegeAdminRecord | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);

  protected readonly view = computed(() => {
    const r = this.data();
    if (!r) return null;
    const { enabled, total } = r.permissions;
    return {
      eyebrow: `College Admin · ${r.loginID}`,
      title: r.nameEn,
      description: r.college.nameEn,
      strip: [
        ['Admin ID', r.loginID],
        ['Arabic Name', r.nameAr || '—'],
        ['University Email', r.email],
        ['Mobile', r.mobile],
        ['Account created', cairoDateText(r.createdAt)],
        ['Last sign-in', lastSignInText(r.lastSignInAt)],
        ['Status', r.status],
      ] as [string, string][],
      college: {
        ...r.college,
        dean: `Dean: ${r.college.deanName ?? 'Not assigned'}`,
        studentsText: formatCount(r.college.students),
        instructorsText: formatCount(r.college.instructors),
      },
      ring: total > 0 ? Math.round((enabled / total) * 100) : 0,
      permissionsText: `${enabled} of ${total} College Admin permissions are on`,
      activity: r.recentActivity.slice(0, 5).map((item) => ({ when: activityTimeText(item.occurredAt), text: activitySentence(item.type, item.courseCode) })),
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.id = params.get('id') ?? '';
      this.data.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.admin(this.id).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, ADMIN_RECORD_LOAD_ERROR));
      },
    });
  }

  protected open(route: string): void {
    void this.router.navigateByUrl(route);
  }
}
