import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, ScheduleConflict } from '../../models';

export const NETWORK_ERROR_CODE = 'network_error';
export const UNEXPECTED_RESPONSE_CODE = 'unexpected_response';

const NETWORK_ERROR_MESSAGE = 'The server could not be reached. Check your connection and try again.';
const UNEXPECTED_RESPONSE_MESSAGE = 'Something went wrong. Please try again.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readFieldErrors(value: unknown): Record<string, string> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string');
  return entries.length ? Object.fromEntries(entries) : undefined;
}

function readConflicts(value: unknown): ScheduleConflict[] | undefined {
  return Array.isArray(value) ? (value.filter(isRecord) as unknown as ScheduleConflict[]) : undefined;
}

const KNOWN_BODY_KEYS = ['code', 'message', 'fieldErrors', 'conflicts'];

function readDetails(body: Record<string, unknown>): Record<string, string | number | boolean> | undefined {
  const entries = Object.entries(body).filter(
    (entry): entry is [string, string | number | boolean] =>
      !KNOWN_BODY_KEYS.includes(entry[0]) && ['string', 'number', 'boolean'].includes(typeof entry[1]),
  );
  return entries.length ? Object.fromEntries(entries) : undefined;
}

export function isApiError(value: unknown): value is ApiError {
  return isRecord(value) && typeof value['status'] === 'number' && typeof value['code'] === 'string' && typeof value['message'] === 'string';
}

export function toApiError(error: unknown): ApiError {
  if (isApiError(error)) return error;
  if (!(error instanceof HttpErrorResponse) || error.status === 0) {
    return { status: 0, code: NETWORK_ERROR_CODE, message: NETWORK_ERROR_MESSAGE };
  }
  const body: unknown = error.error;
  if (isRecord(body) && typeof body['code'] === 'string' && typeof body['message'] === 'string') {
    const apiError: ApiError = { status: error.status, code: body['code'], message: body['message'] };
    const fieldErrors = readFieldErrors(body['fieldErrors']);
    const conflicts = readConflicts(body['conflicts']);
    if (fieldErrors) apiError.fieldErrors = fieldErrors;
    if (conflicts) apiError.conflicts = conflicts;
    const details = readDetails(body);
    if (details) apiError.details = details;
    return apiError;
  }
  return { status: error.status, code: UNEXPECTED_RESPONSE_CODE, message: UNEXPECTED_RESPONSE_MESSAGE };
}
