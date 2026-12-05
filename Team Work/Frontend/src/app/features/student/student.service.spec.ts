import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StudentContactUpdate } from '../../models';
import { StudentService } from './student.service';

describe('StudentService', () => {
  let http: HttpTestingController;
  let service: StudentService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(StudentService);
  });
  afterEach(() => http.verify());

  it('loads the dashboard from GET /api/student/dashboard', () => {
    service.dashboard().subscribe();
    expect(http.expectOne('/api/student/dashboard').request.method).toBe('GET');
  });

  it('loads the profile from GET /api/me/profile', () => {
    service.profile().subscribe();
    expect(http.expectOne('/api/me/profile').request.method).toBe('GET');
  });

  it('loads the results from GET /api/student/results and the exams from GET /api/student/exams', () => {
    service.getStudentResults().subscribe();
    expect(http.expectOne('/api/student/results').request.method).toBe('GET');
    service.getStudentExams().subscribe();
    expect(http.expectOne('/api/student/exams').request.method).toBe('GET');
  });

  it('loads the transcript from GET /api/student/transcript; a 403 arrives as ApiError', () => {
    let error: unknown;
    service.getStudentTranscript().subscribe({ error: (value: unknown) => (error = value) });
    const request = http.expectOne('/api/student/transcript');
    expect(request.request.method).toBe('GET');
    request.flush({ code: 'permission_disabled', message: 'Off.' }, { status: 403, statusText: 'Forbidden' });
    expect(error).toEqual({ status: 403, code: 'permission_disabled', message: 'Off.' });
  });

  it('a 403 permission_disabled on results or exams arrives as ApiError with the API message', () => {
    const errors: unknown[] = [];
    service.getStudentResults().subscribe({ error: (error: unknown) => errors.push(error) });
    service.getStudentExams().subscribe({ error: (error: unknown) => errors.push(error) });
    http.expectOne('/api/student/results').flush({ code: 'permission_disabled', message: 'Off.' }, { status: 403, statusText: 'Forbidden' });
    http.expectOne('/api/student/exams').flush({ code: 'permission_disabled', message: 'Off.' }, { status: 403, statusText: 'Forbidden' });
    expect(errors).toEqual([
      { status: 403, code: 'permission_disabled', message: 'Off.' },
      { status: 403, code: 'permission_disabled', message: 'Off.' },
    ]);
  });

  it('saves the contact with PUT /api/me/contact', () => {
    const body: StudentContactUpdate = { mobile: '1', address: null, city: 'Hurghada', homePhone: null, emergencyName: null, emergencyPhone: null };
    service.saveContact(body).subscribe();
    const request = http.expectOne('/api/me/contact');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(body);
    request.flush(null);
  });
});
