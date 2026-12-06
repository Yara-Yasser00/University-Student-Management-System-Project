import { permissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertTriangle, LucideCheckCircle2, LucideFileText, LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { forkJoin } from 'rxjs';
import { isApiError } from '../../../core/api/api-error';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { TermService } from '../../../core/term/term.service';
import { AcademicLevel, AdvisorDecision, AvailableCourse, CurrentTerm, RegistrationForm, RegistrationView, termLabel } from '../../../models';
import { InfoStrip } from '../../../shared/info-strip/info-strip';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { Timetable, TimetableConflict, TimetableEvent } from '../../../shared/timetable/timetable';
import { ConflictDialog, LimitDialog } from '../student-dialogs';
import { EMPTY_VALUE, departmentLabel } from '../student-format';
import { countText, fixedText } from '../../../shared/format/portal-format';
import { registrationHeader } from './registration-header';
import {
  ConflictDetails,
  GroupChoice,
  LEVEL_TABS,
  LocalConflict,
  buildEvents,
  closedNotice,
  coursesOfLevel,
  findConflict,
  formatMeeting,
  groupOptionLabel,
  groupTypeLabel,
  initialChoices,
  isPreviousLevel,
  levelIndex,
  localConflictDetails,
  previousLevelNote,
  registeredCourses,
  serverConflictDetails,
} from './registration-rules';
import { StudentRegistrationService } from './student-registration.service';
import { DECISION_APPROVED_TEXT, DECISION_CHANGES_TEXT } from '../registration-form/student-registration-form.page';

export const REGISTRATION_LOAD_ERROR = 'Cannot load course registration. Try again in a moment.';
export const REGISTRATION_ACTION_ERROR = 'The change could not be completed. Try again in a moment.';
export const SAVED_TEXT = 'Registration saved.';

interface OpenConflict {
  details: ConflictDetails;
  events: TimetableEvent[] | null;
  highlight: TimetableConflict | null;
}

@Component({
  selector: 'app-student-registration-page',
  imports: [PageHeading, InfoStrip, Timetable, LimitDialog, ConflictDialog, LucideAlertTriangle, LucideLockKeyhole, LucideSave, LucideCheckCircle2, LucideFileText],
  templateUrl: './student-registration.page.html',
  styles: ':host { display: contents; }',
})
export class StudentRegistrationPage {
  private readonly service = inject(StudentRegistrationService);
  private readonly terms = inject(TermService);
  private readonly permissions = inject(PermissionsService);
  private readonly router = inject(Router);
  protected readonly savedText = SAVED_TEXT;
  protected readonly approvedText = DECISION_APPROVED_TEXT;
  protected readonly changesText = DECISION_CHANGES_TEXT;
  protected readonly decisions = AdvisorDecision;

  protected readonly data = signal<RegistrationView | null>(null);
  protected readonly term = signal<CurrentTerm | null>(null);
  protected readonly loadError = signal('');
  protected readonly level = signal<AcademicLevel | null>(null);
  protected readonly choice = signal<GroupChoice>({});
  protected readonly previewID = signal<number | null>(null);
  protected readonly conflict = signal<OpenConflict | null>(null);
  protected readonly limit = signal<{ limit: number; bandLabel: string } | null>(null);
  protected readonly actionNotice = signal('');
  protected readonly saved = signal(false);
  protected readonly advisor = signal<Pick<RegistrationForm, 'decision' | 'advisorNote'> | null>(null);
  private busy = false;

  protected readonly regOpen = computed(() => this.data()?.status === 'Open' && this.permissions.can('student.registerCourses'));

  protected readonly view = computed(() => {
    const data = this.data();
    const term = this.term();
    if (!data || !term) return null;
    const choice = this.choice();
    const header = registrationHeader(data);
    const studentIndex = levelIndex(data.level);
    const level = this.level() ?? LEVEL_TABS[studentIndex];
    const courses = coursesOfLevel(data.available, level);
    const registeredIDs = new Set(data.registered.map((item) => item.offeringID));
    const registered = registeredCourses(data);
    const preview = data.available.find((course) => course.offeringID === this.previewID() && !registeredIDs.has(course.offeringID));
    const max = data.creditLimit.max;
    const total = data.totalRegisteredHours;
    const registeredConflict = findConflict(buildEvents(registered, choice));
    return {
      eyebrow: `${termLabel(term)}`,
      info: [
        ['Student Name', header.studentName],
        ['Student ID', header.loginID],
        ['Level', data.level],
        ['Department', departmentLabel(header.departmentName)],
        ['Academic Advisor', header.advisorName ?? EMPTY_VALUE],
        ['Cumulative GPA', fixedText(data.cumulativeGPA)],
      ] as [string, string][],
      closedNotice: closedNotice(data.status, this.permissions.can('student.registerCourses'), data.opensAt),
      tabs: LEVEL_TABS.map((tab, index) => ({
        tab,
        active: tab === level,
        locked: index > studentIndex,
        current: index === studentIndex,
        testId: `tab-level-${tab.toLowerCase()}`,
      })),
      level,
      hasCourses: courses.length > 0,
      previousNote: isPreviousLevel(level, data.level) && courses.length ? previousLevelNote(courses) : null,
      credits: `${countText(data.registered.length, 'course')} · ${total} / ${max} credit hours`,
      progress: max > 0 ? Math.min((total / max) * 100, 100) : 100,
      overLimit: total > max,
      allowed: `Allowed: ${max} credit hours · ${data.creditLimit.bandLabel}`,
      rows: courses.map((course) => {
        const selectedID = choice[course.offeringID] ?? null;
        const selected = course.groups.find((group) => group.groupID === selectedID);
        const testCode = course.courseCode.replace(' ', '-');
        const isRegistered = registeredIDs.has(course.offeringID);
        return {
          course,
          isRegistered,
          testCode,
          lecture: formatMeeting(course.lecture.day, course.lecture.startTime, course.lecture.endTime),
          ariaLabel: `${course.courseCode} ${groupTypeLabel(course)} group`,
          options: course.groups.map((group) => ({
            id: group.groupID,
            label: groupOptionLabel(course, group.groupID),
            disabled: group.seatsLeft <= 0,
            selected: group.groupID === selectedID,
          })),
          seats: !course.groups.length ? null : selected && selected.seatsLeft > 0 ? `${selected.seatsLeft} seats left` : 'Full',
        };
      }),
      registeredConflict: !!registeredConflict,
      events: buildEvents(preview ? [...registered, preview] : registered, choice),
      saveDisabled: !this.regOpen() || total > max || !!registeredConflict || !data.registered.length,
    };
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set('');
    forkJoin({ term: this.terms.current(), data: this.service.get() }).subscribe({
      next: ({ term, data }) => {
        this.term.set(term);
        this.apply(data);
      },
      error: () => this.loadError.set(REGISTRATION_LOAD_ERROR),
    });
    this.loadAdvisor();
  }

  private loadAdvisor(): void {
    this.service.getRegistrationForm().subscribe({
      next: (form) => this.advisor.set({ decision: form.decision, advisorNote: form.advisorNote }),
      error: () => this.advisor.set(null),
    });
  }

  protected selectLevel(level: AcademicLevel): void {
    this.level.set(level);
  }

  protected changeGroup(course: AvailableCourse, value: string, select: HTMLSelectElement): void {
    const data = this.data();
    if (!data || this.busy) return;
    const previous = this.choice();
    if (!this.regOpen()) {
      select.value = String(previous[course.offeringID] ?? '');
      return;
    }
    const next: GroupChoice = { ...previous, [course.offeringID]: Number(value) };
    const enrollment = data.registered.find((item) => item.offeringID === course.offeringID);
    const others = registeredCourses(data);
    const events = buildEvents(enrollment ? others : [...others, course], next);
    const overlap = findConflict(events);
    if (overlap) {
      this.openLocalConflict(overlap, events);
      select.value = String(previous[course.offeringID] ?? '');
      return;
    }
    this.actionNotice.set('');
    this.conflict.set(null);
    this.choice.set(next);
    this.saved.set(false);
    if (!enrollment) {
      this.previewID.set(course.offeringID);
      return;
    }
    this.busy = true;
    this.service.changeGroup(enrollment.enrollmentID, Number(value)).subscribe({
      next: () => this.reload(),
      error: (error: unknown) => this.fail(error),
    });
  }

  protected toggle(course: AvailableCourse): void {
    const data = this.data();
    if (!data || this.busy || !this.regOpen()) return;
    const enrollment = data.registered.find((item) => item.offeringID === course.offeringID);
    this.actionNotice.set('');
    if (enrollment) {
      this.busy = true;
      this.service.remove(enrollment.enrollmentID).subscribe({
        next: () => {
          if (this.previewID() === course.offeringID) this.previewID.set(null);
          this.saved.set(false);
          this.reload();
        },
        error: (error: unknown) => this.fail(error),
      });
      return;
    }
    if (data.totalRegisteredHours + course.creditHours > data.creditLimit.max) {
      this.limit.set({ limit: data.creditLimit.max, bandLabel: data.creditLimit.bandLabel });
      return;
    }
    const events = buildEvents([...registeredCourses(data), course], this.choice());
    const overlap = findConflict(events);
    if (overlap) {
      this.openLocalConflict(overlap, events);
      return;
    }
    this.conflict.set(null);
    this.busy = true;
    const groupID = course.groups.length ? (this.choice()[course.offeringID] ?? null) : null;
    this.service.add(course.offeringID, groupID).subscribe({
      next: () => {
        if (this.previewID() === course.offeringID) this.previewID.set(null);
        this.saved.set(false);
        this.reload();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  protected save(): void {
    const view = this.view();
    if (!view || view.saveDisabled || this.busy) return;
    this.actionNotice.set('');
    this.busy = true;
    this.service.save().subscribe({
      next: () => {
        this.busy = false;
        this.saved.set(true);
        this.loadAdvisor();
      },
      error: (error: unknown) => this.fail(error),
    });
  }

  protected openForm(): void {
    void this.router.navigateByUrl('/student/registration-form');
  }

  protected closeConflict(): void {
    this.conflict.set(null);
  }

  protected closeLimit(): void {
    this.limit.set(null);
  }

  private openLocalConflict(overlap: LocalConflict, events: TimetableEvent[]): void {
    this.conflict.set({ details: localConflictDetails(overlap), events, highlight: { first: overlap.first, second: overlap.second } });
  }

  private apply(data: RegistrationView): void {
    this.data.set(data);
    this.choice.set(initialChoices(data, this.choice()));
    const preview = this.previewID();
    if (preview !== null && !data.available.some((course) => course.offeringID === preview && !course.isRegistered)) this.previewID.set(null);
  }

  private reload(): void {
    this.service.get().subscribe({
      next: (data) => {
        this.busy = false;
        this.apply(data);
        this.loadAdvisor();
      },
      error: () => {
        this.busy = false;
        this.actionNotice.set(REGISTRATION_LOAD_ERROR);
      },
    });
  }

  private fail(error: unknown): void {
    const data = this.data();
    const apiError = isApiError(error) ? error : null;
    if (apiError?.code === 'credit_limit_exceeded' && data) {
      const max = Number(apiError.details?.['maxHours']);
      this.limit.set({ limit: Number.isFinite(max) && max > 0 ? max : data.creditLimit.max, bandLabel: data.creditLimit.bandLabel });
    } else if (apiError?.code === 'time_conflict' && apiError.conflicts?.length && data) {
      this.conflict.set({ details: serverConflictDetails(apiError.conflicts[0], data.available), events: null, highlight: null });
    } else {
      this.actionNotice.set(permissionSentence(error, 'student.registerCourses') ?? (apiError?.message || REGISTRATION_ACTION_ERROR));
    }
    this.reload();
  }
}
