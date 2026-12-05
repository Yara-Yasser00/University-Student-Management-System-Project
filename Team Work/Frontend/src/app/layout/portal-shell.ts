import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { LucideBell, LucideCheck, LucideDynamicIcon, LucideLogOut, LucideMenu } from '@lucide/angular';
import { filter, map } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { ErrorScreenService } from '../core/errors/error-screen.service';
import { LookupsService } from '../core/lookups/lookups.service';
import { NotificationsService } from '../core/notifications/notifications.service';
import { ErrorScreen } from '../shared/error-screen/error-screen';
import { NOT_FOUND_TITLE, NotFoundPage } from '../shared/not-found-page/not-found-page';
import { withoutTitle } from '../shared/format/portal-format';
import { displayName, initials, instructorInitials } from './display-name';
import { COLLEGE_SCOPE_FALLBACK, NAV_BY_ROLE, NavItem, ROLE_INFO, activeNavItem, navTestId } from './nav-config';

@Component({
  selector: 'app-portal-shell',
  imports: [RouterOutlet, ErrorScreen, LucideDynamicIcon, LucideBell, LucideCheck, LucideLogOut, LucideMenu],
  templateUrl: './portal-shell.html',
  styles: ':host { display: contents; }',
})
export class PortalShell implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly lookups = inject(LookupsService);
  protected readonly notifications = inject(NotificationsService);

  protected readonly errorScreen = inject(ErrorScreenService);
  protected readonly mobileOpen = signal(false);
  protected readonly notificationsOpen = signal(false);

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  private readonly user = this.auth.currentUser;
  protected readonly nav = computed<readonly NavItem[]>(() => {
    const role = this.auth.role();
    return role ? NAV_BY_ROLE[role] : [];
  });
  protected readonly mobileNav = computed(() => this.nav().slice(0, 4));
  protected readonly missingPage = signal(false);
  protected readonly missingTitle = NOT_FOUND_TITLE;
  protected readonly activeNav = computed<NavItem | undefined>(() => (this.nav().length && !this.missingPage() ? activeNavItem(this.nav(), this.url()) : undefined));
  protected readonly roleInfo = computed(() => {
    const role = this.auth.role();
    return role ? ROLE_INFO[role] : null;
  });
  protected readonly roleShort = computed(() => {
    const info = this.roleInfo();
    if (!info) return '';
    if (this.auth.role() !== 'CollegeAdmin') return info.short;
    return this.lookups.collegeName(this.user()?.collegeCode ?? null) ?? COLLEGE_SCOPE_FALLBACK;
  });
  protected readonly displayName = computed(() => {
    const name = this.user()?.nameEn ?? '';
    return displayName(this.user()?.role === 'Instructor' ? withoutTitle(name) : name);
  });
  protected readonly initials = computed(() => {
    const name = this.user()?.nameEn ?? '';
    return this.user()?.role === 'Instructor' ? instructorInitials(name) : initials(name);
  });

  protected readonly navTestId = navTestId;

  ngOnInit(): void {
    this.errorScreen.shellOpened();
    this.notifications.clear();
    this.notifications.load();
    if (this.auth.role() === 'CollegeAdmin') this.lookups.loadColleges();
  }

  ngOnDestroy(): void {
    this.errorScreen.shellClosed();
  }

  protected onActivate(page: unknown): void {
    this.missingPage.set(page instanceof NotFoundPage);
  }

  protected isActive(item: NavItem): boolean {
    return this.activeNav()?.path === item.path;
  }

  protected go(path: string): void {
    void this.router.navigateByUrl(path);
    this.mobileOpen.set(false);
  }

  protected goToProfile(): void {
    const items = this.nav();
    const profile = items.find((item) => item.label === 'My profile') ?? items[0];
    if (profile) this.go(profile.path);
  }

  protected toggleNotifications(): void {
    this.notificationsOpen.update((open) => !open);
  }

  protected signOut(): void {
    this.mobileOpen.set(false);
    this.auth.signOut();
  }
}
