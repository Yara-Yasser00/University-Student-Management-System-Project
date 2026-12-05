import { Component } from '@angular/core';
import { LucideArchive } from '@lucide/angular';

export const NOT_FOUND_TITLE = 'Page not available in this role';

@Component({
  selector: 'app-not-found-page',
  imports: [LucideArchive],
  template: `
    <div class="portal-content">
      <section class="panel missing-page" data-testid="page-not-found">
        <svg lucideArchive [size]="28"></svg>
        <p class="eyebrow">{{ title }}</p>
        <h1 class="serif-heading">This view belongs elsewhere.</h1>
        <p>Use the workspace navigation to continue.</p>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class NotFoundPage {
  protected readonly title = NOT_FOUND_TITLE;
}
