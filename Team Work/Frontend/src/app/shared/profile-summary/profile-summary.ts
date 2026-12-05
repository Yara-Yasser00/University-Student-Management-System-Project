import { Component, computed, input } from '@angular/core';
import { LucideLockKeyhole, LucideMail, LucidePhone } from '@lucide/angular';

@Component({
  selector: 'app-profile-summary',
  imports: [LucideMail, LucidePhone, LucideLockKeyhole],
  template: `
    <aside class="panel profile-summary" data-testid="profile-summary">
      <div class="profile-cover" [style.background-image]="coverUrl()" aria-hidden="true"></div>
      <div class="profile-avatar">{{ initials() }}</div>
      <h2>{{ name() }}</h2>
      <p>{{ id() }}</p>
      <span class="status-pill status-active">{{ status() }}</span>
      <div class="profile-side-rule"></div>
      <div class="profile-contact"><span><svg lucideMail [size]="14"></svg> {{ email() }}</span><span><svg lucidePhone [size]="14"></svg> {{ phone() }}</span></div>
      <div class="controlled-note"><svg lucideLockKeyhole [size]="14"></svg><span>{{ note() }}</span></div>
    </aside>
  `,
  styles: ':host { display: contents; }',
})
export class ProfileSummary {
  readonly initials = input.required<string>();
  readonly name = input.required<string>();
  readonly id = input.required<string>();
  readonly email = input.required<string>();
  readonly phone = input.required<string>();
  readonly note = input.required<string>();
  readonly status = input('Active account');
  readonly cover = input('/img/fcai.jpg');
  protected readonly coverUrl = computed(() => `url('${this.cover()}')`);
}
