import { Component, input } from '@angular/core';
import { LucideDynamicIcon, LucideIcon } from '@lucide/angular';

@Component({
  selector: 'app-empty-state',
  imports: [LucideDynamicIcon],
  template: `
    <div class="empty-state">
      <svg [lucideIcon]="icon()" [size]="iconSize()"></svg>
      <h3>{{ heading() }}</h3>
      @if (detail()) {
        <p>{{ detail() }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class EmptyState {
  readonly icon = input.required<LucideIcon>();
  readonly heading = input.required<string>();
  readonly detail = input<string>();
  readonly iconSize = input(22);
}
