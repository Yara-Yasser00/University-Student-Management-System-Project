import { Component, input } from '@angular/core';

@Component({
  selector: 'app-info-strip',
  template: `
    <section class="panel student-info-strip {{ className() }}">
      @for (field of fields(); track field[0]) {
        <div class="detail-item"><span>{{ field[0] }}</span><strong>{{ field[1] }}</strong></div>
      }
    </section>
  `,
  styles: ':host { display: contents; }',
})
export class InfoStrip {
  readonly fields = input.required<readonly (readonly [string, string])[]>();
  readonly className = input('');
}
