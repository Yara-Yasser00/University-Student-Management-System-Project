import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideFileDown, LucideFileText, LucideLockKeyhole, LucidePrinter } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { StudentTranscript } from '../../../models';
import { COLLEGE_LOGO } from '../../../shared/hero-banner/college-images';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { letterResultClass, passedLabel } from '../../../shared/format/grading-format';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { gpaText } from '../results/results-format';
import { StudentService } from '../student.service';
import { collegeImages, departmentLabel, longDate } from '../student-format';
import { footerGpa, transcriptTermTitle } from './transcript-format';

export const TRANSCRIPT_LOAD_ERROR = 'Cannot load your transcript. Try again in a moment.';
export const TRANSCRIPT_EYEBROW = 'Academic record';
export const TRANSCRIPT_DESCRIPTION = 'Printable term-by-term student record.';
export const NO_TERMS_HEADING = 'No published results yet';
export const NO_TERMS_DETAIL = 'Published term results will appear here.';

@Component({
  selector: 'app-student-transcript-page',
  imports: [PageHeading, PageHeadingAction, EmptyState, LucidePrinter, LucideFileDown, LucideLockKeyhole, LucideAlertTriangle],
  templateUrl: './student-transcript.page.html',
  styles: ':host { display: contents; }',
})
export class StudentTranscriptPage {
  private readonly service = inject(StudentService);
  private readonly permissions = inject(PermissionsService);
  private readonly auth = inject(AuthService);
  protected readonly letterClass = letterResultClass;
  protected readonly passedText = passedLabel;

  protected readonly data = signal<StudentTranscript | null>(null);
  protected readonly loadError = signal('');

  protected readonly canDownload = computed(() => this.permissions.can('student.downloadTranscript'));
  protected readonly eyebrow = TRANSCRIPT_EYEBROW;
  protected readonly description = TRANSCRIPT_DESCRIPTION;
  protected readonly huLogo = COLLEGE_LOGO.HU;
  protected readonly emptyIcon = LucideFileText;
  protected readonly noTermsHeading = NO_TERMS_HEADING;
  protected readonly noTermsDetail = NO_TERMS_DETAIL;

  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    const { student } = data;
    return {
      issueLine: `Issue date: ${longDate(data.issuedOn)}`,
      collegeLogo: collegeImages(this.auth.currentUser()?.collegeCode ?? null).logo,
      collegeName: student.collegeName,
      info: [
        ['Student Name', student.nameEn],
        ['Student ID', student.loginID],
        ['National ID', student.nationalIDMasked],
        ['College', student.collegeName],
        ['Department', departmentLabel(student.departmentName)],
        ['Level', student.level],
        ['Enrollment Date', longDate(student.enrollmentDate)],
      ] as [string, string][],
      terms: data.terms.map((term) => ({
        ...term,
        title: transcriptTermTitle(term),
        semester: gpaText(term.semesterGPA),
        cumulative: gpaText(term.cumulativeGPA),
      })),
      footerGpa: footerGpa(data.cumulativeGPA),
      totalEarnedHours: data.totalEarnedHours,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    this.service.getStudentTranscript().subscribe({
      next: (data) => this.data.set(data),
      error: (error: unknown) => this.loadError.set(isApiError(error) && error.status === 403 ? error.message : TRANSCRIPT_LOAD_ERROR),
    });
  }

  protected print(): void {
    window.print();
  }
}
