import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NotFoundPage } from '../shared/not-found-page/not-found-page';
import { AuthService, SESSION_STORAGE_KEY, StoredSession } from '../core/auth/auth.service';
import { CurrentUser, UserRole } from '../models';
import { NAV_BY_ROLE, ROLE_INFO, navTestId } from './nav-config';
import { PortalShell } from './portal-shell';

const users: Record<UserRole, CurrentUser> = {
  Student: { loginID: 'ST-TEST-1', role: 'Student', personID: 1, nameEn: 'Mariam Khaled Hassan', email: 'a@hurghada.edu', collegeCode: 'FCAI' },
  Instructor: { loginID: 'INS-TEST', role: 'Instructor', personID: 2, nameEn: 'Dr. Amr Nassar', email: 'b@hurghada.edu', collegeCode: 'FCAI' },
  CollegeAdmin: { loginID: 'ADM-FCAI-T', role: 'CollegeAdmin', personID: 3, nameEn: 'Sara Adel', email: 'c@hurghada.edu', collegeCode: 'FCAI' },
  UniversityAdmin: { loginID: 'ADM-UNI-T', role: 'UniversityAdmin', personID: 4, nameEn: 'Hany Abbas', email: 'd@hurghada.edu', collegeCode: null },
};

describe('PortalShell', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  async function signIn(role: UserRole): Promise<void> {
    const session: StoredSession = { token: 't', expiresAt: new Date(Date.now() + 3_600_000).toISOString(), user: users[role] };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    const restoring = TestBed.inject(AuthService).restoreSession();
    http.expectOne('/api/me/permissions').flush([]);
    await restoring;
  }

  function renderShell(role: UserRole) {
    const fixture = TestBed.createComponent(PortalShell);
    fixture.detectChanges();
    http.expectOne('/api/notifications').flush([]);
    if (role === 'CollegeAdmin') {
      http.expectOne('/api/lookups/colleges').flush([{ collegeCode: 'FCAI', nameEn: 'Faculty of Computers & Artificial Intelligence' }]);
    }
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it.each(Object.keys(NAV_BY_ROLE) as UserRole[])('shows the %s navigation, role and breadcrumb', async (role) => {
    await signIn(role);
    const { element } = renderShell(role);

    const sidebarLinks = Array.from(element.querySelectorAll('.portal-sidebar [data-testid^="link-"]'));
    expect(sidebarLinks.map((link) => link.getAttribute('data-testid'))).toEqual(NAV_BY_ROLE[role].map((item) => `link-${navTestId(item.label)}`));
    expect(element.querySelectorAll('.mobile-nav button').length).toBe(4);
    expect(element.querySelector('[data-testid="text-signed-in-role"]')?.textContent).toBe(ROLE_INFO[role].label);

    const expectedShort = role === 'CollegeAdmin' ? 'Faculty of Computers & Artificial Intelligence' : ROLE_INFO[role].short;
    const parts = Array.from(element.querySelector('[data-testid="text-breadcrumb"]')!.children).map((part) => part.textContent?.trim());
    expect(parts.join(' ')).toBe(`Hurghada University / ${expectedShort} / Dashboard`);
    expect(element.querySelector('.nav-item.active .nav-label')?.textContent).toBe('Dashboard');
  });

  it('F9 (#13): on "Page not available in this role" the breadcrumb names that page, not Dashboard, and no nav item is active', async () => {
    await signIn('Student');
    const { fixture, element } = renderShell('Student');
    (fixture.componentInstance as unknown as { onActivate(page: unknown): void }).onActivate(new NotFoundPage());
    fixture.detectChanges();
    const parts = Array.from(element.querySelector('[data-testid="text-breadcrumb"]')!.children).map((part) => part.textContent?.trim());
    expect(parts.at(-1)).toBe('Page not available in this role');
    expect(parts).not.toContain('Dashboard');
    expect(element.querySelector('.nav-item.active')).toBeNull();
    (fixture.componentInstance as unknown as { onActivate(page: unknown): void }).onActivate({});
    fixture.detectChanges();
    expect(element.querySelector('[data-testid="text-breadcrumb"] b')?.textContent).toBe('Dashboard');
  });

  it('F9 (#26): every rail item, Sign out and the menu button have an accessible name and a title (icon-only in the landscape rail)', async () => {
    await signIn('Instructor');
    const { element } = renderShell('Instructor');
    const items = [...element.querySelectorAll<HTMLButtonElement>('.portal-sidebar .nav-item')];
    expect(items.length).toBeGreaterThan(4);
    for (const item of items) {
      const label = item.querySelector('.nav-label')!.textContent!.trim();
      expect(item.getAttribute('aria-label')).toBe(label);
      expect(item.getAttribute('title')).toBe(label);
    }
    expect(element.querySelector('[data-testid="button-open-navigation"]')!.getAttribute('aria-label')).toBe('Open navigation');
    expect(element.querySelector('[data-testid="button-notifications"]')!.getAttribute('title')).toBe('Notifications');
  });

  it('shows the display name and initials of the signed-in user', async () => {
    await signIn('Student');
    const { element } = renderShell('Student');
    expect(element.querySelector('.header-user-name')?.textContent).toBe('Mariam Hassan');
    expect(element.querySelector('.profile-chip .avatar')?.textContent).toBe('MH');
  });

  it.each([
    ['Instructor', 'Amr Nassar', 'AN'],
    ['Student', 'Mariam Hassan', 'MH'],
    ['CollegeAdmin', 'Sara Adel', 'SA'],
    ['UniversityAdmin', 'Hany Abbas', 'HA'],
  ] as const)('D71: the %s header shows %s and %s (only the Instructor drops the title)', async (role, name, initials) => {
    await signIn(role);
    const { element } = renderShell(role);
    expect(element.querySelector('.header-user-name')?.textContent).toBe(name);
    expect(element.querySelector('.profile-chip .avatar')?.textContent).toBe(initials);
  });

  it('Sign out clears the session and goes to /login', async () => {
    await signIn('Instructor');
    const { element } = renderShell('Instructor');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    element.querySelector<HTMLButtonElement>('[data-testid="button-sign-out"]')!.click();

    expect(TestBed.inject(AuthService).isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('shows no "Demo data" indicator and no welcome toast after sign-in', async () => {
    await signIn('Student');
    const { element } = renderShell('Student');

    expect(element.querySelector('.welcome-toast')).toBeNull();
    expect(element.querySelector('[data-testid="text-demo-indicator"]')).toBeNull();
  });
});
