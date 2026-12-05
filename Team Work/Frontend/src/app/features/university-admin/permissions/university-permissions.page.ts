import { Component, computed, inject, signal } from '@angular/core';
import { LucideAlertTriangle, LucideCheckCircle2, LucideHistory, LucideLockKeyhole, LucideRotateCcw, LucideSave } from '@lucide/angular';
import { isApiError } from '../../../core/api/api-error';
import { PermissionChangeLogItem, PermissionKey, PermissionRole, PermissionRow } from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { loadError, writeError } from '../../college-admin/college-format';
import { UniversityAdminService } from '../university-admin.service';
import { activityTimeText } from '../university-format';

export const PERMISSIONS_LOAD_ERROR = 'Cannot load the permissions. Try again in a moment.';
export const PERMISSIONS_SAVE_ERROR = 'Could not save the permissions. Try again in a moment.';
export const CHANGE_LOG_LOAD_ERROR = 'Cannot load the change log. Try again in a moment.';
export const PERMISSIONS_SAVED = 'Permissions saved. They apply to every college now.';
export const NO_CHANGES_YET = 'No changes yet.';

export const PERMISSION_ROLE_TEXT: Record<PermissionRole, string> = { Student: 'Student', Instructor: 'Instructor', CollegeAdmin: 'College Admin' };
const ROLES: readonly PermissionRole[] = ['Student', 'Instructor', 'CollegeAdmin'];

type Draft = Partial<Record<PermissionKey, boolean>>;

export function dependentsNotice(children: readonly string[], parent: string): string {
  return `“${children.join('”, “')}” was also turned off because it depends on “${parent}”.`;
}

@Component({
  selector: 'app-university-permissions-page',
  imports: [PageHeading, PageHeadingAction, Confirm, StatusPill, LucideAlertTriangle, LucideCheckCircle2, LucideHistory, LucideLockKeyhole, LucideRotateCcw, LucideSave],
  templateUrl: './university-permissions.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityPermissionsPage {
  private readonly service = inject(UniversityAdminService);

  protected readonly roleText = PERMISSION_ROLE_TEXT;
  protected readonly savedText = PERMISSIONS_SAVED;
  protected readonly noChanges = NO_CHANGES_YET;
  protected readonly timeText = activityTimeText;

  protected readonly rows = signal<PermissionRow[] | null>(null);
  protected readonly draft = signal<Draft>({});
  protected readonly tab = signal<PermissionRole>('Student');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly log = signal<PermissionChangeLogItem[] | null>(null);
  protected readonly logError = signal('');
  protected readonly confirm = signal<'save' | 'reset' | null>(null);
  protected readonly hint = signal('');
  protected readonly done = signal(false);
  protected readonly saveError = signal('');
  protected readonly saving = signal(false);

  private readonly labelOf = computed(() => new Map((this.rows() ?? []).map((row) => [row.permissionKey, row.label])));
  private readonly isOn = (row: PermissionRow, draft: Draft) => row.isLocked || !!draft[row.permissionKey];

  protected readonly tabs = computed(() => {
    const rows = this.rows() ?? [];
    const draft = this.draft();
    return ROLES.map((role) => {
      const list = rows.filter((row) => row.role === role);
      return { role, label: PERMISSION_ROLE_TEXT[role], caption: `${list.filter((row) => this.isOn(row, draft)).length} of ${list.length} on` };
    });
  });

  protected readonly groups = computed(() => {
    const draft = this.draft();
    const labels = this.labelOf();
    const list = (this.rows() ?? []).filter((row) => row.role === this.tab());
    const names = [...new Set(list.map((row) => row.groupName))];
    return names.map((name) => ({
      name,
      rows: list
        .filter((row) => row.groupName === name)
        .map((row) => {
          const blocked = !!row.requires && !draft[row.requires];
          return {
            row,
            blocked,
            on: row.isLocked || (!blocked && !!draft[row.permissionKey]),
            changed: !row.isLocked && !!draft[row.permissionKey] !== row.isEnabled,
            requiresText: row.requires ? `Requires “${labels.get(row.requires) ?? row.requires}”` : null,
          };
        }),
    }));
  });

  protected readonly changes = computed(() => {
    const draft = this.draft();
    return (this.rows() ?? []).filter((row) => !row.isLocked && !!draft[row.permissionKey] !== row.isEnabled).map((row) => ({ row, isEnabled: !!draft[row.permissionKey] }));
  });
  protected readonly changeCount = computed(() => {
    const n = this.changes().length;
    return `${n} unsaved ${n === 1 ? 'change' : 'changes'}`;
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.loading.set(true);
    this.service.permissions().subscribe({
      next: (answer) => {
        this.setSaved(answer.permissions);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(loadError(error, PERMISSIONS_LOAD_ERROR));
      },
    });
    this.loadLog();
  }

  protected loadLog(): void {
    this.logError.set('');
    this.service.permissionChangeLog().subscribe({
      next: (page) => this.log.set(page.items),
      error: (error: unknown) => this.logError.set(loadError(error, CHANGE_LOG_LOAD_ERROR)),
    });
  }

  private setSaved(rows: PermissionRow[]): void {
    this.rows.set(rows);
    this.draft.set(Object.fromEntries(rows.map((row) => [row.permissionKey, row.isEnabled])));
  }

  protected toggle(row: PermissionRow): void {
    const draft = this.draft();
    if (row.isLocked || (row.requires && !draft[row.requires])) return;
    const value = !draft[row.permissionKey];
    const next: Draft = { ...draft, [row.permissionKey]: value };
    const children = value ? [] : (this.rows() ?? []).filter((item) => item.requires === row.permissionKey && next[item.permissionKey]);
    for (const child of children) next[child.permissionKey] = false;
    this.hint.set(children.length ? dependentsNotice(children.map((child) => child.label), row.label) : '');
    this.draft.set(next);
    this.done.set(false);
  }

  protected discard(): void {
    this.setSaved(this.rows() ?? []);
    this.hint.set('');
  }

  protected reset(): void {
    this.draft.set(Object.fromEntries((this.rows() ?? []).map((row) => [row.permissionKey, row.isLocked || row.defaultOn])));
    this.confirm.set(null);
    this.hint.set('');
    this.done.set(false);
  }

  protected save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.saveError.set('');
    const changes = this.changes().map(({ row, isEnabled }) => ({ permissionKey: row.permissionKey, isEnabled }));
    this.service.savePermissions({ changes }).subscribe({
      next: (answer) => {
        this.saving.set(false);
        this.confirm.set(null);
        this.setSaved(answer.permissions);
        this.hint.set('');
        this.done.set(true);
        this.loadLog();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.confirm.set(null);
        this.done.set(false);
        const sentence = isApiError(error) && error.status === 400 ? (error.fieldErrors?.['changes'] ?? error.message) : writeError(error, PERMISSIONS_SAVE_ERROR);
        this.saveError.set(sentence);
      },
    });
  }
}
