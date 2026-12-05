import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCheckCircle2, LucidePencil, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { ACADEMIC_LEVEL_ORDER, CollegeRules, CollegeRulesUpdate } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { PageHeading } from '../../../shared/page-heading/page-heading';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import { gpaRangeText, loadError, writeError } from '../college-format';

export const RULES_DESCRIPTION = 'Rules used by registration, attendance warnings and level progression across the college. Press Edit on a card to change its rules.';
export const RULES_LOAD_ERROR = 'Cannot load the academic rules. Try again in a moment.';
export const RULES_ACTION_ERROR = 'Could not save the rules. Try again in a moment.';
export const RULES_CONFIRM_BODY = 'New rules apply to registration and attendance checks from now on. Existing registrations are not changed.';
export const RULE_MESSAGES = {
  progression: 'Each level must start above the previous one, and graduation must be above Senior.',
  load: 'Maximum credit hours must be between 3 and 24.',
  attendance: 'The deprivation threshold must be below the warning threshold.',
} as const;

export type RuleSection = 'progression' | 'load' | 'attendance';
const SECTION_NAMES: Record<RuleSection, string> = { progression: 'level progression', load: 'credit load', attendance: 'attendance thresholds' };
const API_KEYS: Record<RuleSection, string> = { progression: 'levelProgression', load: 'creditLoad', attendance: 'attendance' };

interface RulesDraft {
  progression: string[];
  graduation: string;
  load: { ruleID: number; value: string }[];
  warning: string;
  deprivation: string;
}

const num = (value: string): number | null => (value.trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null);

export function draftInvalid(section: RuleSection, draft: RulesDraft): boolean {
  if (section === 'progression') {
    const values = [0, ...draft.progression.map(num), num(draft.graduation)];
    return values.some((value) => value === null) || values.some((value, index) => index > 0 && (value as number) <= (values[index - 1] as number));
  }
  if (section === 'attendance') {
    const warning = num(draft.warning);
    const deprivation = num(draft.deprivation);
    return warning === null || deprivation === null || deprivation >= warning || warning > 100 || deprivation < 0;
  }
  return draft.load.some((row) => {
    const value = num(row.value);
    return value === null || value < 3 || value > 24;
  });
}

export const ATTENDANCE_VALUE_MESSAGES = {
  warning: 'Enter a warning percent from 0 to 100.',
  deprivation: 'Enter a deprivation percent from 0 to 100.',
} as const;

export function attendanceMessage(draft: Pick<RulesDraft, 'warning' | 'deprivation'>): string {
  const warning = num(draft.warning);
  const deprivation = num(draft.deprivation);
  if (warning === null || warning < 0 || warning > 100) return ATTENDANCE_VALUE_MESSAGES.warning;
  if (deprivation === null || deprivation < 0 || deprivation > 100) return ATTENDANCE_VALUE_MESSAGES.deprivation;
  return deprivation >= warning ? RULE_MESSAGES.attendance : '';
}

export function rulesBody(section: RuleSection, draft: RulesDraft): CollegeRulesUpdate {
  if (section === 'progression') {
    const [sophomoreCredits, juniorCredits, seniorCredits] = draft.progression.map(Number);
    return { levelProgression: { sophomoreCredits, juniorCredits, seniorCredits, graduationCredits: Number(draft.graduation) } };
  }
  if (section === 'attendance') return { attendance: { warningPercent: Number(draft.warning), deprivationPercent: Number(draft.deprivation) } };
  return { creditLoad: draft.load.map((row) => ({ ruleID: row.ruleID, maxCreditHours: Number(row.value) })) };
}

@Component({
  selector: 'app-college-rules-page',
  imports: [NgTemplateOutlet, PageHeading, Confirm, LucidePencil, LucideSave, LucideCheckCircle2, LucideAlertTriangle],
  templateUrl: './college-rules.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeRulesPage {
  private readonly service = inject(CollegeAdminService);
  private readonly collegeName = injectCollegeName();

  protected readonly description = RULES_DESCRIPTION;
  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly data = signal<CollegeRules | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly editing = signal<RuleSection | null>(null);
  protected readonly draft = signal<RulesDraft>({ progression: [], graduation: '', load: [], warning: '', deprivation: '' });
  protected readonly confirming = signal(false);
  protected readonly saved = signal<RuleSection | null>(null);
  protected readonly apiMessage = signal('');
  private savedTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly eyebrow = computed(() => [this.collegeName(), 'Governance'].filter(Boolean).join(' · '));
  protected readonly invalid = computed(() => {
    const section = this.editing();
    return section ? draftInvalid(section, this.draft()) : false;
  });
  protected readonly warning = computed(() => {
    const section = this.editing();
    if (!section) return '';
    if (!this.invalid()) return this.apiMessage();
    return section === 'attendance' ? attendanceMessage(this.draft()) || RULE_MESSAGES.attendance : RULE_MESSAGES[section];
  });
  protected readonly view = computed(() => {
    const data = this.data();
    if (!data) return null;
    const p = data.levelProgression;
    return {
      levels: [0, p.sophomoreCredits, p.juniorCredits, p.seniorCredits].map((value, index) => ({ level: this.levels[index], text: `${value}+` })),
      graduation: String(p.graduationCredits),
      load: data.creditLoad.map((rule) => ({ ruleID: rule.ruleID, range: gpaRangeText(rule), hours: String(rule.maxCreditHours) })),
      warning: String(data.attendance.warningPercent),
      deprivation: String(data.attendance.deprivationPercent),
    };
  });
  protected readonly confirmTitle = computed(() => {
    const section = this.editing();
    return section ? `Save ${SECTION_NAMES[section]}?` : '';
  });
  protected readonly confirmBody = RULES_CONFIRM_BODY;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.savedTimer) clearTimeout(this.savedTimer);
    });
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.rules().subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.data.set(null);
        this.error.set(loadError(error, RULES_LOAD_ERROR));
      },
    });
  }

  protected startEdit(section: RuleSection): void {
    const data = this.data();
    if (!data || this.editing()) return;
    const p = data.levelProgression;
    this.draft.set({
      progression: [p.sophomoreCredits, p.juniorCredits, p.seniorCredits].map(String),
      graduation: String(p.graduationCredits),
      load: data.creditLoad.map((rule) => ({ ruleID: rule.ruleID, value: String(rule.maxCreditHours) })),
      warning: String(data.attendance.warningPercent),
      deprivation: String(data.attendance.deprivationPercent),
    });
    this.apiMessage.set('');
    this.saved.set(null);
    this.editing.set(section);
  }

  protected cancel(): void {
    this.editing.set(null);
    this.apiMessage.set('');
  }

  protected setProgression(index: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draft.update((draft) => ({ ...draft, progression: draft.progression.map((item, i) => (i === index ? value : item)) }));
  }

  protected setGraduation(event: Event): void {
    this.draft.update((draft) => ({ ...draft, graduation: (event.target as HTMLInputElement).value }));
  }

  protected setLoad(ruleID: number, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draft.update((draft) => ({ ...draft, load: draft.load.map((row) => (row.ruleID === ruleID ? { ...row, value } : row)) }));
  }

  protected setAttendance(field: 'warning' | 'deprivation', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.draft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected loadDraft(ruleID: number): string {
    return this.draft().load.find((row) => row.ruleID === ruleID)?.value ?? '';
  }

  protected save(): void {
    const section = this.editing();
    this.confirming.set(false);
    if (!section || this.invalid()) return;
    this.service.saveRules(rulesBody(section, this.draft())).subscribe({
      next: (data) => {
        this.data.set(data);
        this.editing.set(null);
        this.apiMessage.set('');
        this.saved.set(section);
        if (this.savedTimer) clearTimeout(this.savedTimer);
        this.savedTimer = setTimeout(() => this.saved.set(null), 2500);
      },
      error: (error: unknown) => {
        const fieldMessage = isApiError(error) ? error.fieldErrors?.[API_KEYS[section]] : undefined;
        this.apiMessage.set(fieldMessage || writeError(withPermissionSentence(error, 'college.editRules'), RULES_ACTION_ERROR));
      },
    });
  }
}
