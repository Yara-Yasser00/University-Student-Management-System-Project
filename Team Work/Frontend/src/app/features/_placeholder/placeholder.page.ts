import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionsService } from '../../core/auth/permissions.service';

@Component({
  selector: 'app-placeholder-page',
  template: `
    <div class="portal-content">
      <section class="panel" style="padding: 20px">
        <p class="eyebrow">Temporary page</p>
        <h1 class="serif-heading" data-testid="text-placeholder-title">{{ title() }}</h1>
        @if (user(); as signedIn) {
          <p data-testid="text-placeholder-user">{{ signedIn.nameEn }} · {{ signedIn.role }} · {{ signedIn.loginID }}</p>
          <p data-testid="text-placeholder-permissions">Enabled permissions: {{ permissions.enabledCount() }}</p>
          <button type="button" class="btn-primary" (click)="auth.signOut()" data-testid="button-placeholder-sign-out">Sign out</button>
        } @else {
          <p data-testid="text-placeholder-user">Not signed in</p>
        }
      </section>
    </div>
  `,
})
export class PlaceholderPage {
  protected readonly auth = inject(AuthService);
  protected readonly permissions = inject(PermissionsService);
  protected readonly user = computed(() => this.auth.currentUser());
  protected readonly title = toSignal(inject(ActivatedRoute).data.pipe(map((data) => String(data['title'] ?? ''))), { initialValue: '' });
}
