import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-hero-banner',
  template: `
    <section class="hu-hero" [class.hu-hero-compact]="compact()" [attr.data-testid]="testId()">
      <div class="hu-hero-photo" [style.background-image]="photoUrl()" aria-hidden="true"></div>
      <div class="hu-hero-body">
        <div class="hu-hero-id">
          @if (logo()) {
            <img class="hu-hero-logo" [src]="logo()" [alt]="logoAlt() ?? ''" />
          }
          <div>
            @if (kicker()) {
              <p class="hu-hero-date">{{ kicker() }}</p>
            }
            <h1>{{ title() }}</h1>
            @if (subtitle()) {
              <p class="hu-hero-sub">{{ subtitle() }}</p>
            }
          </div>
        </div>
        <ng-content />
      </div>
    </section>
  `,
  styles: ':host { display: contents; }',
})
export class HeroBanner {
  readonly photo = input.required<string>();
  readonly logo = input<string>();
  readonly logoAlt = input<string>();
  readonly kicker = input<string>();
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly compact = input(false);
  readonly testId = input<string>();
  protected readonly photoUrl = computed(() => `url('${this.photo()}')`);
}
