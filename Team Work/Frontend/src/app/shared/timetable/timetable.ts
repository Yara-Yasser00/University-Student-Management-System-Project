import { Component, computed, input } from '@angular/core';
import { AcademicLevel } from '../../models';

export type TimetableEventType = 'Lecture' | 'Section' | 'Lab';

export interface TimetableEvent {
  courseCode: string;
  courseName: string;
  type: TimetableEventType;
  group?: number;
  day: string;
  start: string;
  end: string;
  instructor: string;
  room: string;
  level?: AcademicLevel;
}

export type TimetableColorBy = 'type' | 'level';

export type TimetableLayout = 'board' | 'schedule';

export function timetableLanes(events: readonly TimetableEvent[]): number[] {
  const lanes: TimetableEvent[][] = [];
  return events.map((event) => {
    let index = lanes.findIndex((lane) => !lane.some((other) => other.start < event.end && event.start < other.end));
    if (index < 0) index = lanes.push([]) - 1;
    lanes[index].push(event);
    return index;
  });
}

export const TIMETABLE_LEVEL_LEGEND: readonly AcademicLevel[] = ['Sophomore', 'Junior', 'Senior'];

export interface TimetableConflict {
  first: TimetableEvent;
  second: TimetableEvent;
}

export const TIMETABLE_DAYS: readonly string[] = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'];

const BOARD_START_HOUR = 8;
const HOUR_WIDTH_PERCENT = 10;

function timeAsHours(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours + minutes / 60;
}

export function timetableBlock(start: string, end: string): { left: string; width: string } {
  const from = timeAsHours(start);
  const to = timeAsHours(end);
  return {
    left: `${(from - BOARD_START_HOUR) * HOUR_WIDTH_PERCENT}%`,
    width: `${(to - from) * HOUR_WIDTH_PERCENT}%`,
  };
}

function sameMeeting(a: TimetableEvent, b: TimetableEvent): boolean {
  return a.courseCode === b.courseCode && a.type === b.type && a.day === b.day && a.start === b.start && a.end === b.end;
}

@Component({
  selector: 'app-timetable',
  template: `
    <section class="panel registration-calendar student-calendar">
      <div class="section-heading">
        <div><p class="eyebrow">{{ title() }}</p><h2>08:00–18:00</h2></div>
        <span class="sample-note" data-testid="text-timetable-note">{{ note() }}</span>
      </div>
      <div class="student-timetable-board" [class.ca-timetable]="layout() === 'schedule'">
        <div class="student-time-header">
          <strong>Day / Time</strong>
          <div class="student-hour-ruler">
            @for (hour of hours; track hour) {
              <span>{{ hour }}</span>
            }
          </div>
        </div>
        @for (day of days(); track day) {
          <div class="student-day-row" [style.min-height]="rowHeight(day)">
            <strong class="student-day-label">{{ day }}</strong>
            <div class="student-hour-cells" [style.min-height]="rowHeight(day)">
              @for (cell of cells; track cell) {
                <i></i>
              }
              @for (event of eventsOf(day); track $index) {
                @if (layout() === 'schedule') {
                  <article class="student-timetable-event event-{{ event.type.toLowerCase() }}" [style.left]="block(event).left" [style.width]="block(event).width"
                    [style.top.px]="8 + laneOf(day, $index) * 92" style="bottom: auto; height: 84px">
                    <strong>{{ event.type }}{{ event.group ? ' ' + event.group : '' }} · {{ event.courseCode }}</strong>
                    <span>{{ event.courseName }}</span>
                    <small>{{ event.instructor }} · {{ event.room }}</small>
                  </article>
                } @else if (colorBy() === 'level') {
                  <article class="student-timetable-event level-{{ levelClass(event) }}" [style.left]="block(event).left" [style.width]="block(event).width">
                    <strong>{{ event.level }} · {{ event.type }}</strong>
                    <span><b class="student-code">{{ event.courseCode }}</b> – {{ event.courseName }}</span>
                    <small>{{ event.room }} · {{ event.start }}–{{ event.end }}</small>
                  </article>
                } @else {
                  <article class="student-timetable-event event-{{ event.type.toLowerCase() }}" [class.event-conflict]="isConflicting(event)" [style.left]="block(event).left" [style.width]="block(event).width">
                    <strong>{{ event.type }}{{ event.group ? ' ' + event.group : '' }}</strong>
                    <span><b class="student-code">{{ event.courseCode }}</b> – {{ event.courseName }}</span>
                    <small>{{ event.instructor }}</small>
                    <small>{{ event.room }} · {{ event.start }}–{{ event.end }}</small>
                  </article>
                }
              }
            </div>
          </div>
        }
      </div>
      @if (colorBy() === 'level') {
        <div class="activity-legend level-legend" data-testid="timetable-legend">
          @for (level of levelLegend; track level) {
            <span class="legend-{{ level.toLowerCase() }}">{{ level }}</span>
          }
        </div>
      } @else {
        <div class="activity-legend">
          <span class="legend-lecture">Lecture</span>
          <span class="legend-section">Section</span>
          <span class="legend-lab">Lab</span>
        </div>
      }
      <div class="student-mobile-agenda">
        @for (day of days(); track day) {
          @if (eventsOf(day).length) {
            <section>
              <h3>{{ day }}</h3>
              @for (event of eventsOf(day); track $index) {
                @if (colorBy() === 'level') {
                  <article class="student-agenda-event level-{{ levelClass(event) }}">
                    <strong>{{ event.start }}–{{ event.end }} · {{ event.level }}</strong>
                    <span><b class="student-code">{{ event.courseCode }}</b> – {{ event.courseName }}</span>
                    <small>{{ event.room }}</small>
                  </article>
                } @else {
                  <article class="student-agenda-event event-{{ event.type.toLowerCase() }}" [class.event-conflict]="isConflicting(event)">
                    <strong>{{ event.start }}–{{ event.end }} · {{ event.type }}{{ event.group ? ' ' + event.group : '' }}</strong>
                    <span><b class="student-code">{{ event.courseCode }}</b> – {{ event.courseName }}</span>
                    <small>{{ event.instructor }} · {{ event.room }}</small>
                  </article>
                }
              }
            </section>
          }
        }
        @if (!events().length) {
          <p class="muted-cell">{{ emptyText() }}</p>
        }
      </div>
    </section>
  `,
  styles: ':host { display: contents; }',
})
export class Timetable {
  readonly events = input.required<readonly TimetableEvent[]>();
  readonly days = input<readonly string[]>(TIMETABLE_DAYS);
  readonly title = input('Weekly timetable');
  readonly conflict = input<TimetableConflict | null>(null);
  readonly colorBy = input<TimetableColorBy>('type');
  readonly layout = input<TimetableLayout>('board');
  readonly note = input('Times shown for the selected term');
  readonly emptyText = input('No registered class meetings.');

  protected readonly levelLegend = TIMETABLE_LEVEL_LEGEND;

  protected readonly hours = Array.from({ length: 11 }, (_, index) => `${String(index + 8).padStart(2, '0')}:00`);
  protected readonly cells = Array.from({ length: 10 }, (_, index) => index);

  private readonly byDay = computed(() => {
    const map = new Map<string, TimetableEvent[]>();
    for (const day of this.days()) {
      map.set(day, this.events().filter((event) => event.day === day).sort((a, b) => a.start.localeCompare(b.start)));
    }
    return map;
  });

  private readonly lanesByDay = computed(() => {
    const map = new Map<string, number[]>();
    for (const day of this.days()) map.set(day, timetableLanes(this.byDay().get(day) ?? []));
    return map;
  });

  protected laneOf(day: string, index: number): number {
    return this.lanesByDay().get(day)?.[index] ?? 0;
  }

  protected rowHeight(day: string): string | null {
    if (this.layout() !== 'schedule') return null;
    const lanes = this.lanesByDay().get(day) ?? [];
    return `${Math.max(1, ...lanes.map((lane) => lane + 1)) * 92 + 16}px`;
  }

  protected eventsOf(day: string): readonly TimetableEvent[] {
    return this.byDay().get(day) ?? [];
  }

  protected levelClass(event: TimetableEvent): string {
    return (event.level ?? '').toLowerCase();
  }

  protected block(event: TimetableEvent): { left: string; width: string } {
    return timetableBlock(event.start, event.end);
  }

  protected isConflicting(event: TimetableEvent): boolean {
    const conflict = this.conflict();
    return Boolean(conflict && [conflict.first, conflict.second].some((item) => sameMeeting(item, event)));
  }
}
