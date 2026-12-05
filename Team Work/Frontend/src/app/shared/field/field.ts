import { Component, input } from '@angular/core';

@Component({
  selector: 'app-field',
  template: `<label class="form-label ca-field" [class.ca-field-wide]="wide()">{{ label() }}<ng-content /></label>`,
  styles: ':host { display: contents; }',
})
export class Field {
  readonly label = input.required<string>();
  readonly wide = input(false);
}
