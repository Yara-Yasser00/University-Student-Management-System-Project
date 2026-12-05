import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowLeft, LucideBookOpen, LucideBuilding2, LucideGraduationCap, LucideIcon, LucideLayers, LucideUsers } from '@lucide/angular';
import { UniversityCollegeRecord } from '../../../models';
import { GENERAL_DIVISION } from '../../../shared/format/portal-format';
import { HeroBanner } from '../../../shared/hero-banner/hero-banner';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { MetricCard, MetricTone } from '../../../shared/metric-card/metric-card';
import { Ring } from '../../../shared/ring/ring';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { injectTermLabel } from '../../college-admin/college-context';
import { isNotFound, loadError } from '../../college-admin/college-format';
import { UniversityAdminService } from '../university-admin.service';
import { formatCount, termStatusRows, universityCollegeImages } from '../university-format';

export const COLLEGE_RECORD_LOAD_ERROR = 'Cannot load the college record. Try again in a moment.';

@Component({
  selector: 'app-university-college-record-page',
  imports: [HeroBanner, InfoStrip, MetricCard, StatusPill, Ring, LucideAlertTriangle, LucideArrowLeft, LucideLayers],
  templateUrl: './university-college-record.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityCollegeRecordPage {
  private readonly service = inject(UniversityAdminService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private code = '';

  protected readonly termLabel = injectTermLabel();
  protected readonly data = signal<UniversityCollegeRecord | null>(null);
  protected readonly error = signal('');
  protected readonly notFound = signal(false);
  protected readonly loading = signal(false);

  protected readonly view = computed(() => {
    const r = this.data();
    if (!r) return null;
    const images = universityCollegeImages(r.collegeCode);
    const metric = (label: string, value: number, detail: string, icon: LucideIcon, tone: MetricTone) => ({ label, value: formatCount(value), detail, icon, tone });
    const rows = [
      { key: 'general', name: GENERAL_DIVISION, note: 'Freshman and Sophomore', count: r.generalDivisionCount },
      ...r.studentsByDepartment.map((row) => ({ key: String(row.departmentID), name: row.name, note: null as string | null, count: row.count })),
    ];
    const max = Math.max(1, ...rows.map((row) => row.count));
    const levelMax = Math.max(1, ...r.studentsByLevel.map((row) => row.count));
    return {
      photo: images.photo,
      logo: images.logo,
      kicker: `College record · ${r.collegeCode} · Established ${r.establishedYear}`,
      title: r.nameEn,
      strip: [
        ['Dean', r.deanName ?? 'Not assigned'],
        ['College Admin', r.admin?.nameEn ?? 'Not assigned'],
        ['Admin Email', r.admin?.email ?? '—'],
        ['Admin Mobile', r.admin?.mobile ?? '—'],
        ['Established', String(r.establishedYear)],
        ['Status', r.status],
      ] as [string, string][],
      noAdmin: r.admin === null,
      metrics: [
        metric('Students', r.metrics.students, 'Across 4 levels', LucideUsers, 'teal'),
        metric('Instructors', r.metrics.instructors, 'Active teaching staff', LucideGraduationCap, 'gold'),
        metric('Courses', r.metrics.courses, 'In the catalogue', LucideBookOpen, 'coral'),
        metric('Departments', r.metrics.departments, 'Academic departments', LucideBuilding2, 'navy'),
      ],
      departments: rows.map((row) => ({ ...row, countText: formatCount(row.count), width: Math.max(3, (row.count / max) * 100) })),
      totalLine: `${GENERAL_DIVISION} (Freshman and Sophomore) + departments (Junior and Senior) = ${formatCount(r.metrics.students)} students`,
      termRows: termStatusRows(r.termStatus),
      levels: r.studentsByLevel.map((row) => ({ ...row, countText: formatCount(row.count), height: (row.count / levelMax) * 100 })),
      success: r.successRate ? { ...r.successRate, assessedText: formatCount(r.successRate.assessed), passedText: formatCount(r.successRate.passed) } : null,
    };
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      this.code = params.get('code') ?? '';
      this.data.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.error.set('');
    this.notFound.set(false);
    this.loading.set(true);
    this.service.college(this.code).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        if (isNotFound(error)) this.notFound.set(true);
        else this.error.set(loadError(error, COLLEGE_RECORD_LOAD_ERROR));
      },
    });
  }

  protected open(route: string): void {
    void this.router.navigateByUrl(route);
  }
}
