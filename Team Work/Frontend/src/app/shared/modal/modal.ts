import { DialogKeys } from '../dialog-keys/dialog-keys';
import { Component, input, output } from '@angular/core';
import { LucideX } from '@lucide/angular';

@Component({
  selector: 'app-modal',
  imports: [DialogKeys, LucideX],
  template: `
    <div class="student-dialog-backdrop" (mousedown)="close.emit()">
      <section class="panel ca-modal {{ className() }}" [class.ca-modal-wide]="wide()" role="dialog" aria-modal="true" [attr.aria-label]="title()" appDialogKeys (dialogEscape)="close.emit()" (mousedown)="$event.stopPropagation()" [attr.data-testid]="testId()">
        <div class="ca-modal-head">
          <div>
            @if (eyebrow()) {
              <p class="eyebrow">{{ eyebrow() }}</p>
            }
            <h2>{{ title() }}</h2>
          </div>
          <button class="icon-button" (click)="close.emit()" aria-label="Close" title="Close"><svg lucideX [size]="16"></svg></button>
        </div>
        <div class="ca-modal-body"><ng-content /></div>
        <div class="ca-modal-foot"><ng-content select="[appModalFooter]" /></div>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class Modal {
  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
  readonly wide = input(false);
  readonly className = input('');
  readonly testId = input<string>();
  readonly close = output<void>();
}
