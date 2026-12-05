import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideAward, LucideClock3 } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { isApiError } from '../../../core/api/api-error';
import { TermService } from '../../../core/term/term.service';
import { CurrentTerm, StudentResults, termLabel } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { letterResultClass, passedLabel } from '../../../shared/format/grading-format';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { StudentService } from '../student.service';
import { departmentLabel } from '../student-format';
import { gpaText, gradingRows, hoursText, termTitle } from './results-format';

export const RESULTS_LOAD_ERROR = 'Cannot load your academic results. Try again in a moment.';
export const NO_RESULTS_HEADING = 'No results yet';
export const NO_RESULTS_DETAIL = 'Your term results will appear here after they are published.';

@Component({
  selector: 'app-student-results-page',
  imports: [PageHeading, InfoStrip, EmptyState, LucideAlertTriangle],
  templateUrl: './student-results.page.html',
  styles: ':host { display: contents; }',
})
export class StudentResultsPage {
  private readonly service = inject(StudentService);
  private readonly terms = inject(TermService);
  protected readonly letterClass = letterResultClass;
  protected readonly passedText = passedLabel;

  protected readonly data = signal<StudentResults | null>(null);
  protected readonly term = signal<CurrentTerm | null>(null);
  protected readonly loadError = signal('');

  protected readonly clockIcon = LucideClock3;
  protected readonly resultsIcon = LucideAward;
  protected readonly noResultsHeading = NO_RESULTS_HEADING;
  protected readonly noResultsDetail = NO_RESULTS_DETAIL;

  protected readonly view = computed(() => {
    const data = this.data();
    const term = this.term();
    if (!data || !term) return null;
    return {
      eyebrow: `${termLabel(term)}`,
      info: [
        ['Student Name', data.student.nameEn],
        ['Student ID', data.student.loginID],
        ['Level', data.student.level],
        ['Department', departmentLabel(data.student.departmentName)],
        ['Enrollment Status', data.student.academicStatus],
      ] as [string, string][],
      terms: data.terms.map((item) => ({
        ...item,
        title: termTitle(item),
        summary: [
          { label: 'Registered Hours', value: hoursText(item.registeredHours), gpa: false },
          { label: 'Earned Hours', value: hoursText(item.earnedHours), gpa: false },
          { label: 'Semester GPA', value: gpaText(item.semesterGPA), gpa: true },
          { label: 'Cumulative GPA', value: gpaText(item.cumulativeGPA), gpa: true },
        ],
      })),
      grading: gradingRows(data.gradeScale),
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    forkJoin({ term: this.terms.current(), data: this.service.getStudentResults() }).subscribe({
      next: ({ term, data }) => {
        this.term.set(term);
        this.data.set(data);
      },
      error: (error: unknown) => this.loadError.set(isApiError(error) && error.status === 403 ? (permissionSentence(error, 'student.viewGrades') ?? error.message) : RESULTS_LOAD_ERROR),
    });
  }
}
