import { Component, input } from '@angular/core';
import { groupedText } from '../format/portal-format';

export interface BarRow {
  label: string;
  value: number;
  note?: string;
}

export function barWidth(value: number, max: number): number {
  return Math.max(2, (value / max) * 100);
}

@Component({
  selector: 'app-bars',
  template: `
    <div class="ca-bars">
      @for (row of rows(); track row.label) {
        <div class="ca-bar-row">
          <span class="ca-bar-label">{{ row.label }}</span>
          <div class="ca-bar-track"><i [style.width.%]="width(row.value)"></i></div>
          <strong>{{ format(row.value) }}</strong>
          @if (row.note) {
            <small>{{ row.note }}</small>
          }
        </div>
      }
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class Bars {
  readonly rows = input.required<readonly BarRow[]>();
  readonly max = input.required<number>();
  protected width(value: number): number {
    return barWidth(value, this.max());
  }
  protected format(value: number): string {
    return groupedText(value);
  }
}
