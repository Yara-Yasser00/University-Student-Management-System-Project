import { Component, computed, input } from '@angular/core';
import { LucideDynamicIcon, LucideIcon } from '@lucide/angular';
import { AnimatedValue } from '../animated-value/animated-value';

export type MetricTone = 'teal' | 'coral' | 'gold' | 'navy';

@Component({
  selector: 'app-metric-card',
  imports: [LucideDynamicIcon, AnimatedValue],
  template: `
    <div class="metric-card tone-{{ tone() }}" [attr.data-testid]="testId()">
      <div class="metric-icon"><svg [lucideIcon]="icon()" [size]="17"></svg></div>
      <p>{{ label() }}</p>
      <strong class="metric-number"><app-animated-value [value]="value()" /></strong>
      <small>{{ detail() }}</small>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class MetricCard {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly detail = input.required<string>();
  readonly icon = input.required<LucideIcon>();
  readonly tone = input<MetricTone>('teal');
  protected readonly testId = computed(() => `metric-${this.label().toLowerCase().replaceAll(' ', '-')}`);
}
