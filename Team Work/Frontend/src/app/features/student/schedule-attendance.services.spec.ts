import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { ApiError } from '../../models';
import { StudentAttendanceService } from './attendance/student-attendance.service';
import { attendanceCourse, scheduleSample } from './schedule-attendance.testing';
import { StudentScheduleService } from './schedule/student-schedule.service';

describe('Student schedule and attendance services', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('StudentScheduleService loads GET /api/student/schedule', () => {
    let result: unknown;
    TestBed.inject(StudentScheduleService).get().subscribe((value) => (result = value));
    const request = http.expectOne('/api/student/schedule');
    expect(request.request.method).toBe('GET');
    request.flush(scheduleSample());
    expect(result).toEqual(scheduleSample());
  });

  it('StudentAttendanceService loads GET /api/student/attendance', () => {
    let result: unknown;
    const body = { student: scheduleSample().student, advisor: { name: 'Dr. Amr Nassar' }, courses: [attendanceCourse()] };
    TestBed.inject(StudentAttendanceService).get().subscribe((value) => (result = value));
    const request = http.expectOne('/api/student/attendance');
    expect(request.request.method).toBe('GET');
    request.flush(body);
    expect(result).toEqual(body);
  });

  it.each([
    ['schedule', (): Observable<unknown> => TestBed.inject(StudentScheduleService).get(), '/api/student/schedule'],
    ['attendance', (): Observable<unknown> => TestBed.inject(StudentAttendanceService).get(), '/api/student/attendance'],
  ] as const)('%s: a 403 permission_disabled arrives as ApiError with the API message', (_name, call, url) => {
    let error: ApiError | undefined;
    call().subscribe({ error: (value: ApiError) => (error = value) });
    http.expectOne(url).flush({ code: 'permission_disabled', message: 'Turned off.' }, { status: 403, statusText: 'Forbidden' });
    expect(error).toEqual({ status: 403, code: 'permission_disabled', message: 'Turned off.' });
  });
});
