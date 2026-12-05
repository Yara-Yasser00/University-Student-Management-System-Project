import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideArrowRight, LucideSearch, LucideUsers } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { ACADEMIC_LEVEL_ORDER, AcademicLevel, AdviseeList } from '../../../models';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { departmentLabel } from '../../../shared/format/portal-format';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { PersonCell } from '../../../shared/person-cell/person-cell';
import { InstructorService } from '../instructor.service';
import { adviseeCount, attendancePill, defaultLevel, filterAdvisees, gpaText } from './advising-format';

export const ADVISING_LOAD_ERROR = 'Cannot load your advisees. Try again in a moment.';

@Component({
  selector: 'app-instructor-advising-page',
  imports: [PageHeading, PersonCell, EmptyState, LucideSearch, LucideArrowRight, LucideAlertTriangle],
  templateUrl: './instructor-advising.page.html',
  styles: ':host { display: contents; }',
})
export class InstructorAdvisingPage {
  private readonly service = inject(InstructorService);
  private readonly router = inject(Router);

  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly usersIcon = LucideUsers;

  protected readonly data = signal<AdviseeList | null>(null);
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  private readonly chosenLevel = signal<AcademicLevel | null>(null);
  protected readonly query = signal('');

  protected readonly level = computed<AcademicLevel>(() => {
    const data = this.data();
    return this.chosenLevel() ?? (data ? defaultLevel(data.levelCounts) : 'Junior');
  });

  protected readonly rows = computed(() => {
    const data = this.data();
    if (!data) return [];
    return filterAdvisees(data.advisees, this.level(), this.query()).map((item) => ({
      ...item,
      department: departmentLabel(item.departmentName),
      gpa: gpaText(item.cumulativeGPA),
      credits: `${item.earnedHours} / ${data.requiredHours}`,
      attendance: attendancePill(item.attendancePercent, item.attendanceStatus),
    }));
  });

  protected readonly countText = computed(() => adviseeCount(this.rows().length));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.advisees().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(isApiError(error) && error.status === 403 && error.message ? (permissionSentence(error, 'instructor.viewAdvisees') ?? error.message) : ADVISING_LOAD_ERROR);
      },
    });
  }

  protected selectLevel(level: AcademicLevel): void {
    this.chosenLevel.set(level);
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected open(studentID: number): void {
    void this.router.navigateByUrl(`/instructor/advising/${studentID}`);
  }
}
