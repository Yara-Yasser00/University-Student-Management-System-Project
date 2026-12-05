import { DialogKeys } from '../../shared/dialog-keys/dialog-keys';
import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { LucideAlertTriangle } from '@lucide/angular';
import { ConflictDetails } from './registration/registration-rules';

@Component({
  selector: 'app-limit-dialog',
  imports: [DialogKeys, LucideAlertTriangle],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="close.emit()">
      <section class="student-dialog panel" role="dialog" aria-modal="true" aria-labelledby="limit-dialog-title" appDialogKeys (dialogEscape)="close.emit()" (mousedown)="$event.stopPropagation()" data-testid="dialog-credit-limit">
        <div class="student-dialog-icon"><svg lucideAlertTriangle [size]="21"></svg></div>
        <div>
          <p class="eyebrow">Registration check</p>
          <h2 id="limit-dialog-title">Credit hour limit reached</h2>
          <p>Your maximum is <strong>{{ limit() }} credit hours</strong> per term ({{ bandLabel() }}). Remove a course first, then add this course again.</p>
          <button #okButton class="btn-primary" (click)="close.emit()" data-testid="button-limit-ok">OK</button>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class LimitDialog {
  readonly limit = input.required<number>();
  readonly bandLabel = input.required<string>();
  readonly close = output<void>();

  private readonly okButton = viewChild.required<ElementRef<HTMLButtonElement>>('okButton');

  constructor() {
    afterNextRender(() => this.okButton().nativeElement.focus());
  }
}

@Component({
  selector: 'app-conflict-dialog',
  imports: [DialogKeys, LucideAlertTriangle],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="close.emit()">
      <section class="student-dialog panel" role="dialog" aria-modal="true" aria-labelledby="registration-dialog-title" appDialogKeys (dialogEscape)="close.emit()" (mousedown)="$event.stopPropagation()" data-testid="dialog-time-conflict">
        <div class="student-dialog-icon"><svg lucideAlertTriangle [size]="21"></svg></div>
        <div>
          <p class="eyebrow">Registration check</p>
          <h2 id="registration-dialog-title">Time conflict</h2>
          @let c = conflict();
          <p><strong>{{ c.firstName }}</strong> ({{ c.firstCode }}) overlaps <strong>{{ c.secondName }}</strong> ({{ c.secondCode }}) on {{ c.day }}, {{ c.from }}–{{ c.to }}. Choose another group before adding the course.</p>
          <button #okButton class="btn-primary" (click)="close.emit()" data-testid="button-conflict-ok">Choose another time</button>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class ConflictDialog {
  readonly conflict = input.required<ConflictDetails>();
  readonly close = output<void>();

  private readonly okButton = viewChild.required<ElementRef<HTMLButtonElement>>('okButton');

  constructor() {
    afterNextRender(() => this.okButton().nativeElement.focus());
  }
}
