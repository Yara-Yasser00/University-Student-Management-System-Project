import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AppNotification } from '../../models';
import { NotificationsService } from './notifications.service';

const list: AppNotification[] = [
  { notificationID: 1, title: 'One', body: 'First', isRead: false, createdAt: '2026-11-25T08:00:00Z' },
  { notificationID: 2, title: 'Two', body: 'Second', isRead: false, createdAt: '2026-11-25T07:00:00Z' },
  { notificationID: 3, title: 'Three', body: 'Third', isRead: true, createdAt: '2026-11-25T06:00:00Z' },
];

describe('NotificationsService', () => {
  let service: NotificationsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(NotificationsService);
    http = TestBed.inject(HttpTestingController);
    service.load();
    http.expectOne({ method: 'GET', url: '/api/notifications' }).flush(list);
  });

  afterEach(() => http.verify());

  it('loads the list and counts the unread items', () => {
    expect(service.notifications().length).toBe(3);
    expect(service.unreadCount()).toBe(2);
  });

  it('marks one notification as read after the API answers', () => {
    service.markRead(1);
    expect(service.unreadCount()).toBe(2);
    http.expectOne({ method: 'POST', url: '/api/notifications/1/read' }).flush(null, { status: 204, statusText: 'No Content' });
    expect(service.unreadCount()).toBe(1);
    expect(service.notifications().find((item) => item.notificationID === 1)?.isRead).toBe(true);
  });

  it('marks all notifications as read', () => {
    service.markAllRead();
    http.expectOne({ method: 'POST', url: '/api/notifications/read-all' }).flush(null, { status: 204, statusText: 'No Content' });
    expect(service.unreadCount()).toBe(0);
  });

  it('keeps the list as it was when a call fails', () => {
    const before = service.notifications();
    service.markRead(2);
    http.expectOne('/api/notifications/2/read').flush({ code: 'not_found', message: 'Notification not found.' }, { status: 404, statusText: 'Not Found' });
    service.markAllRead();
    http.expectOne('/api/notifications/read-all').flush({ code: 'server_error', message: 'Error' }, { status: 500, statusText: 'Error' });
    service.load();
    http.expectOne('/api/notifications').error(new ProgressEvent('error'));
    expect(service.notifications()).toBe(before);
    expect(service.unreadCount()).toBe(2);
  });
});
