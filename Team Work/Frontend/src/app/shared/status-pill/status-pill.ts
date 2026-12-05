import { Component, computed, input } from '@angular/core';

export type StatusTone = 'status-active' | 'status-warn' | 'status-danger' | 'status-neutral';

const GREEN = ['Active', 'Published', 'Open', 'Approved', 'Passed'];
const AMBER = ['Submitted', 'Scheduled', 'Unpublished changes'];
const RED = ['Inactive', 'Closed', 'Failed', 'Returned'];

export function statusTone(status: string): StatusTone {
  if (GREEN.includes(status)) return 'status-active';
  if (AMBER.includes(status)) return 'status-warn';
  if (RED.includes(status)) return 'status-danger';
  return 'status-neutral';
}

@Component({
  selector: 'app-status-pill',
  template: `<span class="status-pill {{ tone() }}">{{ status() }}</span>`,
  styles: ':host { display: contents; }',
})
export class StatusPill {
  readonly status = input.required<string>();
  protected readonly tone = computed(() => statusTone(this.status()));
}
