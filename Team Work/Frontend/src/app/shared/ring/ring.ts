import { Component, computed, input } from '@angular/core';
import { AnimatedValue } from '../animated-value/animated-value';

export function ringColor(value: number): string {
  return value >= 85 ? 'hsl(150 42% 38%)' : value >= 70 ? 'hsl(37 78% 48%)' : 'hsl(var(--destructive))';
}

@Component({
  selector: 'app-ring',
  imports: [AnimatedValue],
  template: `
    <span class="attendance-ring" [style.background]="background()">
      <span><strong><app-animated-value [value]="value() + '%'" /></strong><small>{{ label() }}</small></span>
    </span>
  `,
  styles: ':host { display: contents; }',
})
export class Ring {
  readonly value = input.required<number>();
  readonly label = input.required<string>();
  protected readonly background = computed(() => {
    const value = this.value();
    return `conic-gradient(${ringColor(value)} ${value}%, hsl(var(--secondary)) ${value}% 100%)`;
  });
}
