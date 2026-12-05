import { Component, input } from '@angular/core';

@Component({
  selector: 'app-person-cell',
  template: `<div class="person-cell"><strong>{{ name() }}</strong><small>{{ sub() }}</small></div>`,
  styles: ':host { display: contents; }',
})
export class PersonCell {
  readonly name = input.required<string>();
  readonly sub = input.required<string>();
}
