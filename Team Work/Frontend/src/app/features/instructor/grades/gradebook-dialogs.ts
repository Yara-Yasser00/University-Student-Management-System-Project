import { DialogKeys } from '../../../shared/dialog-keys/dialog-keys';
import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { LucideAlertTriangle, LucideSend } from '@lucide/angular';

@Component({
  selector: 'app-grades-blocked-dialog',
  imports: [DialogKeys, LucideAlertTriangle],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="close.emit()">
      <section class="student-dialog panel" role="alertdialog" aria-modal="true" aria-labelledby="submit-blocked-title" appDialogKeys (dialogEscape)="close.emit()" (mousedown)="$event.stopPropagation()" data-testid="dialog-grades-incomplete">
        <div class="student-dialog-icon"><svg lucideAlertTriangle [size]="21"></svg></div>
        <div>
          <p class="eyebrow">{{ courseCode() }} · cannot submit yet</p>
          <h2 id="submit-blocked-title">{{ invalid() > 0 ? 'Some grades are invalid' : 'Some grades are missing' }}</h2>
          <p data-testid="text-blocked-detail">
            @if (missing() > 0) {
              <strong>{{ missing() }} grade entries</strong> are still empty for <strong>{{ studentsMissing() }} students</strong>.
            }
            @if (invalid() > 0) {
              <strong>{{ invalid() }} entries</strong> are outside the allowed range.
            }
            Complete every component for every student, then submit again.
          </p>
          <div class="action-row">
            <button #closeButton type="button" class="btn-secondary" (click)="close.emit()" data-testid="button-blocked-close">Close</button>
            @if (missing() > 0) {
              <button #showButton type="button" class="btn-primary" (click)="showMissing.emit()" data-testid="button-show-missing">Show missing grades</button>
            }
          </div>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class GradesBlockedDialog {
  readonly courseCode = input.required<string>();
  readonly missing = input.required<number>();
  readonly studentsMissing = input.required<number>();
  readonly invalid = input.required<number>();
  readonly close = output<void>();
  readonly showMissing = output<void>();

  private readonly closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly showButton = viewChild<ElementRef<HTMLButtonElement>>('showButton');

  constructor() {
    afterNextRender(() => (this.showButton() ?? this.closeButton()).nativeElement.focus());
  }
}

@Component({
  selector: 'app-grades-submit-dialog',
  imports: [DialogKeys, LucideSend],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="close.emit()">
      <section class="student-dialog panel" role="dialog" aria-modal="true" aria-labelledby="submit-grades-title" appDialogKeys (dialogEscape)="close.emit()" (mousedown)="$event.stopPropagation()" data-testid="dialog-submit-grades">
        <div class="student-dialog-icon ins-dialog-icon"><svg lucideSend [size]="19"></svg></div>
        <div>
          <p class="eyebrow">{{ courseCode() }} · {{ studentCount() }} students</p>
          <h2 id="submit-grades-title">Submit grades to College?</h2>
          <p>After submitting, grades are locked and sent to the College Admin for approval. You cannot edit them unless the College Admin returns them.</p>
          <div class="action-row">
            <button type="button" class="btn-secondary" (click)="close.emit()" data-testid="button-cancel-submit">Cancel</button>
            <button #confirmButton type="button" class="btn-primary" (click)="confirm.emit()" data-testid="button-confirm-submit">Submit grades</button>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class GradesSubmitDialog {
  readonly courseCode = input.required<string>();
  readonly studentCount = input.required<number>();
  readonly close = output<void>();
  readonly confirm = output<void>();

  private readonly confirmButton = viewChild.required<ElementRef<HTMLButtonElement>>('confirmButton');

  constructor() {
    afterNextRender(() => this.confirmButton().nativeElement.focus());
  }
}
