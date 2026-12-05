import { HttpRequest } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { mockAccountInactive, mockAuthHandlers } from './mock-auth.handlers';
import { MockHandler, MockResult, fail } from './mock-http';
import { mockLookupHandlers } from './mock-lookups.handlers';
import { mockSharedHandlers } from './mock-shared.handlers';
import { mockAdminProfileHandlers } from './mock-admin-profile.handlers';
import { mockCollegeAdminHandlers } from './mock-college-admin.handlers';
import { mockCollegeExamsResultsHandlers } from './mock-college-exams-results';
import { mockUniversityHandlers } from './mock-university.handlers';
import { mockUniversityStatsPermissionsHandlers } from './mock-university-stats-permissions';

export const MOCK_HANDLERS: readonly MockHandler[] = [...mockAuthHandlers, ...mockSharedHandlers, ...mockLookupHandlers, ...mockAdminProfileHandlers, ...mockCollegeAdminHandlers, ...mockCollegeExamsResultsHandlers, ...mockUniversityHandlers, ...mockUniversityStatsPermissionsHandlers];

export function resolveMockRequest(request: HttpRequest<unknown>): MockResult {
  const path = request.url.slice(environment.apiBaseUrl.length).split('?')[0];
  if (!(request.method === 'POST' && path === '/auth/login')) {
    const inactive = mockAccountInactive(request);
    if (inactive) return inactive;
  }
  for (const handler of MOCK_HANDLERS) {
    if (handler.method !== request.method) continue;
    const match = handler.urlPattern.exec(path);
    if (match) return handler.handle(request, match.slice(1));
  }
  return fail(404, 'mock_not_implemented', `No mock handler for ${request.method} ${request.url}.`);
}
