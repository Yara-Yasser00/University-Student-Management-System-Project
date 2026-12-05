import { Component, inject, input } from '@angular/core';
import { LucideAlertTriangle } from '@lucide/angular';
import { ErrorScreenService } from '../../core/errors/error-screen.service';

@Component({
  selector: 'app-error-screen',
  imports: [LucideAlertTriangle],
  template: `
    <div class="portal-content">
      <section class="panel missing-page" role="alert" data-testid="page-error">
        <svg lucideAlertTriangle [size]="28"></svg>
        <p class="eyebrow">Something went wrong</p>
        <h1 class="serif-heading">This page hit an error.</h1>
        <p>The rest of the portal is still running. Try again, or use the navigation to open another page.</p>
        <button type="button" class="btn-primary" (click)="screen.clear()" data-testid="button-error-retry">Try again</button>
      </section>
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class ErrorScreen {
  protected readonly screen = inject(ErrorScreenService);

  readonly error = input<unknown>(null);
}
