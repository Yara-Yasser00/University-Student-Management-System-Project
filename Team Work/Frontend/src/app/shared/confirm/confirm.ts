import { DialogKeys } from '../dialog-keys/dialog-keys';
import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { LucideAlertTriangle, LucideCheckCircle2 } from '@lucide/angular';

@Component({
  selector: 'app-confirm',
  imports: [DialogKeys, LucideAlertTriangle, LucideCheckCircle2],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="cancel.emit()">
      <section class="student-dialog panel" role="alertdialog" aria-modal="true" [attr.aria-label]="title()" appDialogKeys (dialogEscape)="cancel.emit()" (mousedown)="$event.stopPropagation()" data-testid="dialog-confirm">
        <div class="student-dialog-icon" [class.ins-dialog-icon]="!danger()">
          @if (danger()) {
            <svg lucideAlertTriangle [size]="20"></svg>
          } @else {
            <svg lucideCheckCircle2 [size]="20"></svg>
          }
        </div>
        <div>
          <h2>{{ title() }}</h2>
          <p>{{ body() }}</p>
          <ng-content />
          <div class="action-row">
            <button class="btn-secondary" (click)="cancel.emit()">Cancel</button>
            <button #confirmButton class="btn-primary" [class.ca-danger]="danger()" (click)="confirm.emit()" [disabled]="confirmDisabled()" data-testid="button-confirm">{{ confirmLabel() }}</button>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class Confirm {
  readonly title = input.required<string>();
  readonly body = input.required<string>();
  readonly confirmLabel = input.required<string>();
  readonly danger = input(false);
  readonly confirmDisabled = input(false);
  readonly cancel = output<void>();
  readonly confirm = output<void>();

  private readonly confirmButton = viewChild.required<ElementRef<HTMLButtonElement>>('confirmButton');

  constructor() {
    afterNextRender(() => {
      if (!this.confirmDisabled()) this.confirmButton().nativeElement.focus();
    });
  }
}
