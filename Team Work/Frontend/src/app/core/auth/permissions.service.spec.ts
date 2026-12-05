import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PermissionState } from '../../models';
import { PermissionsService } from './permissions.service';

describe('PermissionsService', () => {
  let service: PermissionsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PermissionsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function load(list: PermissionState[]): void {
    service.load().subscribe();
    http.expectOne({ method: 'GET', url: '/api/me/permissions' }).flush(list);
  }

  it('returns false for every key until the list is loaded', () => {
    expect(service.loaded()).toBe(false);
    expect(service.can('student.viewProfile')).toBe(false);
  });

  it('returns true only for keys that are present and enabled', () => {
    load([
      { permissionKey: 'student.viewProfile', isEnabled: true },
      { permissionKey: 'student.registerCourses', isEnabled: false },
    ]);
    expect(service.loaded()).toBe(true);
    expect(service.can('student.viewProfile')).toBe(true);
    expect(service.can('student.registerCourses')).toBe(false);
    expect(service.can('student.viewGrades')).toBe(false);
    expect(service.enabledCount()).toBe(1);
  });

  it('F2.6 (A2): accepts the University Admin answer [] as a loaded, empty list', () => {
    load([]);
    expect(service.loaded()).toBe(true);
    expect(service.permissions()).toEqual([]);
    expect(service.can('student.viewProfile')).toBe(false);
  });

  it('clear() switches everything back to false', () => {
    load([{ permissionKey: 'student.viewProfile', isEnabled: true }]);
    service.clear();
    expect(service.loaded()).toBe(false);
    expect(service.can('student.viewProfile')).toBe(false);
  });

  it('keeps everything false when the request fails', () => {
    service.load().subscribe();
    http.expectOne('/api/me/permissions').flush({ code: 'server_error', message: 'Error' }, { status: 500, statusText: 'Error' });
    expect(service.can('student.viewProfile')).toBe(false);
  });
});
