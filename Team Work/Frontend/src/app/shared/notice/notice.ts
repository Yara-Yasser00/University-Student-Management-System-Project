import { DialogKeys } from '../dialog-keys/dialog-keys';
import { Component, ElementRef, afterNextRender, input, output, viewChild } from '@angular/core';
import { LucideAlertTriangle } from '@lucide/angular';

export type NoticeTone = 'warn' | 'info';

@Component({
  selector: 'app-notice',
  imports: [DialogKeys, LucideAlertTriangle],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="close.emit()">
      <section class="student-dialog panel" role="alertdialog" aria-modal="true" aria-label="Notice" appDialogKeys (dialogEscape)="close.emit()" (mousedown)="$event.stopPropagation()" data-testid="dialog-notice">
        <div class="student-dialog-icon" [class.ins-dialog-icon]="tone() === 'info'"><svg lucideAlertTriangle [size]="20"></svg></div>
        <div>
          <h2>{{ title() || (tone() === 'warn' ? 'Cannot save this change' : 'Done') }}</h2>
          <p>{{ message() }}</p>
          <button #okButton class="btn-primary" (click)="close.emit()">OK</button>
        </div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class Notice {
  readonly message = input.required<string>();
  readonly tone = input<NoticeTone>('warn');
  readonly title = input('');
  readonly close = output<void>();

  private readonly okButton = viewChild.required<ElementRef<HTMLButtonElement>>('okButton');

  constructor() {
    afterNextRender(() => this.okButton().nativeElement.focus());
  }
}
