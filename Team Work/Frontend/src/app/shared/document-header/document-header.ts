import { Component, computed, inject, input } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { collegeImages } from '../format/portal-format';
import { COLLEGE_LOGO } from '../hero-banner/college-images';

@Component({
  selector: 'app-document-header',
  template: `
    <div class="student-document-header" data-testid="document-header">
      <img class="document-logo" [src]="huLogo" alt="Hurghada University" />
      <div class="document-title-block"><strong>HURGHADA UNIVERSITY</strong><h2>{{ title() }}</h2><p>{{ line() }}</p></div>
      <img class="document-logo" [src]="collegeLogo()" alt="College seal" />
    </div>
  `,
  styles: ':host { display: contents; }',
})
export class DocumentHeader {
  private readonly auth = inject(AuthService);
  readonly title = input.required<string>();
  readonly line = input('');
  protected readonly huLogo = COLLEGE_LOGO.HU;
  protected readonly collegeLogo = computed(() => collegeImages(this.auth.currentUser()?.collegeCode ?? null).logo);
}
