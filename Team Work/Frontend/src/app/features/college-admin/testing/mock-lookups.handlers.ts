import { mockCollegeLookups } from './mock-university-data';
import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import { MockHandler, ok } from './mock-http';

export const mockLookupHandlers: MockHandler[] = [
  {
    method: 'GET',
    urlPattern: /^\/lookups\/colleges$/,
    handle: (request) => (mockUserFromRequest(request) ? ok(mockCollegeLookups()) : unauthorized()),
  },
];
