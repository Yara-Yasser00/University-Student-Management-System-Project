import { Component, input } from '@angular/core';

export type StatCardTone = 'present' | 'late' | 'absent' | 'total' | 'muted';

@Component({
  selector: 'app-stat-card',
  template: `<div class="student-summary-card attendance-stat stat-{{ tone() }}"><span>{{ label() }}</span><strong>{{ value() }}</strong><small>{{ hint() }}</small></div>`,
  styles: ':host { display: contents; }',
})
export class StatCard {
  readonly label = input.required<string>();
  readonly value = input.required<number | string>();
  readonly hint = input.required<string>();
  readonly tone = input.required<StatCardTone>();
}
