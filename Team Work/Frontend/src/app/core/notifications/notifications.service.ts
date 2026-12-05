import { Injectable, computed, inject, signal } from '@angular/core';
import { AppNotification } from '../../models';
import { ApiClient } from '../api/api-client';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly api = inject(ApiClient);
  private readonly list = signal<readonly AppNotification[]>([]);

  readonly notifications = this.list.asReadonly();
  readonly unreadCount = computed(() => this.list().filter((item) => !item.isRead).length);

  load(): void {
    this.api.get<AppNotification[]>('/notifications').subscribe({
      next: (items) => this.list.set(Array.isArray(items) ? items : []),
      error: () => undefined,
    });
  }

  markRead(notificationID: number): void {
    this.api.post<void>(`/notifications/${notificationID}/read`).subscribe({
      next: () => this.list.update((items) => items.map((item) => (item.notificationID === notificationID ? { ...item, isRead: true } : item))),
      error: () => undefined,
    });
  }

  markAllRead(): void {
    this.api.post<void>('/notifications/read-all').subscribe({
      next: () => this.list.update((items) => items.map((item) => ({ ...item, isRead: true }))),
      error: () => undefined,
    });
  }

  clear(): void {
    this.list.set([]);
  }
}
