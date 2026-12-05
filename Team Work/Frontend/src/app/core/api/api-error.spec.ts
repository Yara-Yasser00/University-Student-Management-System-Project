import { HttpErrorResponse } from '@angular/common/http';
import { NETWORK_ERROR_CODE, UNEXPECTED_RESPONSE_CODE, toApiError } from './api-error';

describe('toApiError', () => {
  it('keeps the API error body, the status and the 409 conflicts', () => {
    const conflicts = [{ type: 'room', first: 'IS 301', second: 'CS 315', day: 'Sun', from: '09:00:00', to: '10:30:00' }];
    const error = new HttpErrorResponse({ status: 409, error: { code: 'schedule_conflict', message: 'Conflict', conflicts } });
    expect(toApiError(error)).toEqual({ status: 409, code: 'schedule_conflict', message: 'Conflict', conflicts });
  });

  it('keeps the other simple values of the body as details', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: { code: 'credit_limit_exceeded', message: 'Limit', currentHours: 21, courseHours: 3, maxHours: 21, nested: { a: 1 } },
    });
    expect(toApiError(error).details).toEqual({ currentHours: 21, courseHours: 3, maxHours: 21 });
  });

  it('F2.6 (A4): keeps a 500 server_error as a page error with no field errors', () => {
    const error = new HttpErrorResponse({ status: 500, error: { code: 'server_error', message: 'An unexpected error occurred.' } });
    const apiError = toApiError(error);
    expect(apiError).toEqual({ status: 500, code: 'server_error', message: 'An unexpected error occurred.' });
    expect(apiError.fieldErrors).toBeUndefined();
  });

  it('keeps field errors', () => {
    const error = new HttpErrorResponse({ status: 400, error: { code: 'validation', message: 'Invalid', fieldErrors: { mobile: 'Required' } } });
    expect(toApiError(error).fieldErrors).toEqual({ mobile: 'Required' });
  });

  it('returns status 0 and a generic message when the server cannot be reached', () => {
    const error = new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') });
    expect(toApiError(error)).toMatchObject({ status: 0, code: NETWORK_ERROR_CODE });
  });

  it('returns a generic error with the HTTP status for any other body', () => {
    const error = new HttpErrorResponse({ status: 500, error: '<html>Server error</html>' });
    expect(toApiError(error)).toMatchObject({ status: 500, code: UNEXPECTED_RESPONSE_CODE });
  });
});
