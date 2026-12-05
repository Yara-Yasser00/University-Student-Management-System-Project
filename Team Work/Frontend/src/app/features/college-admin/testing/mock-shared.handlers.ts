import { AppNotification, UserRole } from '../../../models';
import { MOCK_CURRENT_TERM, MOCK_NOTIFICATIONS } from './mock-data';
import { mockUserFromRequest, unauthorized } from './mock-auth.handlers';
import { MockHandler, fail, ok } from './mock-http';

const MOCK_STARTED_AT = Date.now();
const HOUR = 60 * 60 * 1000;

const notificationsByRole = new Map<UserRole, AppNotification[]>();

function notificationsFor(role: UserRole): AppNotification[] {
  let list = notificationsByRole.get(role);
  if (!list) {
    list = MOCK_NOTIFICATIONS[role].map((item, index) => ({
      ...item,
      createdAt: new Date(MOCK_STARTED_AT - (index + 1) * HOUR).toISOString(),
    }));
    notificationsByRole.set(role, list);
  }
  return list;
}

export function resetMockNotifications(): void {
  notificationsByRole.clear();
}

export const mockSharedHandlers: MockHandler[] = [
  {
    method: 'GET',
    urlPattern: /^\/terms\/current$/,
    handle: (request) => (mockUserFromRequest(request) ? ok({ ...MOCK_CURRENT_TERM }) : unauthorized()),
  },
  {
    method: 'GET',
    urlPattern: /^\/notifications$/,
    handle: (request) => {
      const user = mockUserFromRequest(request);
      return user ? ok(notificationsFor(user.role).map((item) => ({ ...item }))) : unauthorized();
    },
  },
  {
    method: 'POST',
    urlPattern: /^\/notifications\/read-all$/,
    handle: (request) => {
      const user = mockUserFromRequest(request);
      if (!user) return unauthorized();
      notificationsFor(user.role).forEach((item) => (item.isRead = true));
      return ok(null, 204);
    },
  },
  {
    method: 'POST',
    urlPattern: /^\/notifications\/(\d+)\/read$/,
    handle: (request, [id]) => {
      const user = mockUserFromRequest(request);
      if (!user) return unauthorized();
      const item = notificationsFor(user.role).find((notification) => notification.notificationID === Number(id));
      if (!item) return fail(404, 'not_found', 'Notification not found.');
      item.isRead = true;
      return ok(null, 204);
    },
  },
];
