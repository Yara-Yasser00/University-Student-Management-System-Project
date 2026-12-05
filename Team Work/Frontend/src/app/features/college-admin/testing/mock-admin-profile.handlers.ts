import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import { mockCollegeAdminProfile, saveCollegeAdminContact } from './mock-college-admin.handlers';
import { MockHandler, fail, ok } from './mock-http';
import { mockUniversityAdminProfile, saveUniversityAdminContact } from './mock-university.handlers';

export const mockAdminProfileHandlers: MockHandler[] = [
  {
    method: 'GET',
    urlPattern: /^\/me\/profile$/,
    handle: (request) => {
      const user = mockUserFromRequest(request);
      if (!user) return unauthorized();
      if (user.role === 'CollegeAdmin') return ok(mockCollegeAdminProfile(user));
      if (user.role === 'UniversityAdmin') return ok(mockUniversityAdminProfile(user));
      return fail(404, 'mock_not_implemented', 'The admin test fixture answers only the admin profiles.');
    },
  },
  {
    method: 'PUT',
    urlPattern: /^\/me\/contact$/,
    handle: (request) => {
      const user = mockUserFromRequest(request);
      if (!user) return unauthorized();
      if (user.role === 'CollegeAdmin') return saveCollegeAdminContact(user, request.body);
      if (user.role === 'UniversityAdmin') return saveUniversityAdminContact(user, request.body);
      return fail(404, 'mock_not_implemented', 'The admin test fixture answers only the admin contacts.');
    },
  },
];
