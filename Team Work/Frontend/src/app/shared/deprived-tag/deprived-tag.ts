import { Component } from '@angular/core';

export const DEPRIVED_TEXT = 'Deprived of the final exam';

@Component({
  selector: 'app-deprived-tag',
  template: `<span class="status-pill status-danger deprived-tag" data-testid="tag-deprived">{{ text }}</span>`,
  styles: ':host { display: contents; }',
})
export class DeprivedTag {
  protected readonly text = DEPRIVED_TEXT;
}
