import { Component, Directive, contentChild, input } from '@angular/core';

@Directive({ selector: '[appPageHeadingAction]' })
export class PageHeadingAction {}

@Component({
  selector: 'app-page-heading',
  template: `
    <header class="page-header fade-up" [class.no-print]="hideOnPrint()">
      <div>
        <p class="eyebrow">{{ eyebrow() }}</p>
        <h1 class="serif-heading">{{ title() }}</h1>
        @if (description()) {
          <p class="page-description">{{ description() }}</p>
        }
      </div>
      @if (action()) {
        <div class="page-header-action" [attr.data-testid]="actionTestId()"><ng-content select="[appPageHeadingAction]" /></div>
      }
    </header>
  `,
  styles: ':host { display: contents; }',
})
export class PageHeading {
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly hideOnPrint = input(false);
  readonly actionTestId = input<string>();
  protected readonly action = contentChild(PageHeadingAction);
}
