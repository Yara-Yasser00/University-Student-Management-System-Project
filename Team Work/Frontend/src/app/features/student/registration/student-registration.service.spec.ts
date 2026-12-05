import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { ApiError, RegistrationForm } from '../../../models';
import { StudentRegistrationService } from './student-registration.service';
import { sampleView } from './registration.testing';

describe('StudentRegistrationService', () => {
  let http: HttpTestingController;
  let service: StudentRegistrationService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(StudentRegistrationService);
  });
  afterEach(() => http.verify());

  function failWith(call: Observable<unknown>, url: string, status: number, body: Record<string, unknown>): ApiError {
    let error: ApiError | undefined;
    call.subscribe({ error: (value: ApiError) => (error = value) });
    http.expectOne(url).flush(body, { status, statusText: 'Error' });
    return error!;
  }

  it('loads GET /api/student/registration', () => {
    let result: unknown;
    service.get().subscribe((value) => (result = value));
    const request = http.expectOne('/api/student/registration');
    expect(request.request.method).toBe('GET');
    request.flush(sampleView());
    expect(result).toEqual(sampleView());
  });

  it('adds with POST .../enrollments and sends groupID only when there is one', () => {
    service.add(330, 3301).subscribe();
    const withGroup = http.expectOne('/api/student/registration/enrollments');
    expect(withGroup.request.method).toBe('POST');
    expect(withGroup.request.body).toEqual({ offeringID: 330, groupID: 3301 });
    withGroup.flush({ enrollmentID: 9 }, { status: 201, statusText: 'Created' });

    service.add(201, null).subscribe();
    const noGroup = http.expectOne('/api/student/registration/enrollments');
    expect(noGroup.request.body).toEqual({ offeringID: 201 });
    noGroup.flush(null);
  });

  it('removes with DELETE .../enrollments/{enrollmentID} (204)', () => {
    let done = false;
    service.remove(7).subscribe(() => (done = true));
    const request = http.expectOne('/api/student/registration/enrollments/7');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });
    expect(done).toBe(true);
  });

  it('changes the group with PUT .../enrollments/{enrollmentID}/group (section 9e)', () => {
    service.changeGroup(3, 3202).subscribe();
    const request = http.expectOne('/api/student/registration/enrollments/3/group');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ groupID: 3202 });
    request.flush(null);
  });

  it('saves with POST .../save and returns savedAt and decision', () => {
    let result: unknown;
    service.save().subscribe((value) => (result = value));
    const request = http.expectOne('/api/student/registration/save');
    expect(request.request.method).toBe('POST');
    request.flush({ savedAt: '2026-10-12T09:14:00Z', decision: 'AwaitingSignature' });
    expect(result).toEqual({ savedAt: '2026-10-12T09:14:00Z', decision: 'AwaitingSignature' });
  });

  it('loads GET /api/student/registration-form', () => {
    let result: RegistrationForm | undefined;
    service.getRegistrationForm().subscribe((value) => (result = value));
    const request = http.expectOne('/api/student/registration-form');
    expect(request.request.method).toBe('GET');
    request.flush({ decision: null });
    expect(result?.decision).toBeNull();
  });

  describe('section 9d error codes arrive as ApiError', () => {
    it('credit_limit_exceeded keeps currentHours, courseHours and maxHours', () => {
      const error = failWith(service.add(330, 3301), '/api/student/registration/enrollments', 409, {
        code: 'credit_limit_exceeded', message: 'Limit', currentHours: 21, courseHours: 3, maxHours: 21,
      });
      expect(error).toMatchObject({ status: 409, code: 'credit_limit_exceeded', details: { currentHours: 21, courseHours: 3, maxHours: 21 } });
    });

    it('time_conflict keeps the conflicts', () => {
      const conflicts = [{ type: 'time', first: 'AI 220', second: 'IS 301', day: 'Thu', from: '13:00:00', to: '15:00:00' }];
      const error = failWith(service.add(220, 2201), '/api/student/registration/enrollments', 409, { code: 'time_conflict', message: 'Conflict', conflicts });
      expect(error).toMatchObject({ status: 409, code: 'time_conflict', conflicts });
    });

    it.each([
      ['registration_closed', 403],
      ['permission_disabled', 403],
      ['group_full', 409],
      ['already_registered', 409],
    ])('%s (%i) keeps the code and the message', (code, status) => {
      const error = failWith(service.add(330, 3301), '/api/student/registration/enrollments', status, { code, message: `Message of ${code}` });
      expect(error).toEqual({ status, code, message: `Message of ${code}` });
    });

    it('validation_error keeps the field errors', () => {
      const error = failWith(service.add(330), '/api/student/registration/enrollments', 400, { code: 'validation_error', message: 'Invalid', fieldErrors: { groupID: 'Choose a group.' } });
      expect(error).toMatchObject({ status: 400, code: 'validation_error', fieldErrors: { groupID: 'Choose a group.' } });
    });

    it('the 403 codes also apply to remove, group change and save', () => {
      expect(failWith(service.remove(1), '/api/student/registration/enrollments/1', 403, { code: 'registration_closed', message: 'Closed' }).code).toBe('registration_closed');
      expect(failWith(service.changeGroup(1, 2), '/api/student/registration/enrollments/1/group', 403, { code: 'permission_disabled', message: 'Off' }).code).toBe('permission_disabled');
      expect(failWith(service.save(), '/api/student/registration/save', 409, { code: 'credit_limit_exceeded', message: 'Limit', maxHours: 12 }).details).toEqual({ maxHours: 12 });
    });
  });
});
