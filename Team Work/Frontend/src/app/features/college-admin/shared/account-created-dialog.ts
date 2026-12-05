import { DialogKeys } from '../../../shared/dialog-keys/dialog-keys';
import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { LucideCheckCircle2 } from '@lucide/angular';

@Component({
  selector: 'app-account-created-dialog',
  imports: [DialogKeys, LucideCheckCircle2],
  template: `
    <div class="student-dialog-backdrop">
      <section class="student-dialog panel" role="alertdialog" aria-modal="true" aria-label="Account created" appDialogKeys data-testid="dialog-account-created">
        <div class="student-dialog-icon ins-dialog-icon"><svg lucideCheckCircle2 [size]="20"></svg></div>
        <div>
          <h2>Account created</h2>
          <p data-testid="text-created-name">{{ name() }}</p>
          <div class="detail-item student-readonly-value"><span>Login ID</span><strong data-testid="text-created-login-id">{{ loginID() }}</strong></div>
          <div class="detail-item student-readonly-value"><span>University email</span><strong data-testid="text-created-email">{{ email() }}</strong></div>
          <div class="detail-item student-readonly-value"><span>Temporary password</span><strong data-testid="text-created-password">{{ password() }}</strong></div>
          <p>Give this password to the {{ role() }}. It is shown only once.</p>
          <div class="action-row"><button #doneButton class="btn-primary" (click)="done.emit()" data-testid="button-created-done">Done</button></div>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class AccountCreatedDialog {
  readonly name = input.required<string>();
  readonly loginID = input.required<string>();
  readonly email = input.required<string>();
  readonly password = input.required<string>();
  readonly role = input.required<string>();
  readonly done = output<void>();

  private readonly doneButton = viewChild.required<ElementRef<HTMLButtonElement>>('doneButton');

  constructor() {
    afterNextRender(() => this.doneButton().nativeElement.focus());
  }
}
