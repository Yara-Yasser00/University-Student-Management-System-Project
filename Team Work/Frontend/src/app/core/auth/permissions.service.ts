import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { PermissionKey, PermissionState } from '../../models';
import { ApiClient } from '../api/api-client';

@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private readonly api = inject(ApiClient);
  private readonly states = signal<readonly PermissionState[]>([]);
  private readonly loadedState = signal(false);

  readonly loaded = this.loadedState.asReadonly();
  readonly permissions = this.states.asReadonly();
  readonly enabledCount = computed(() => this.states().filter((item) => item.isEnabled === true).length);

  load(): Observable<void> {
    return this.api.get<PermissionState[]>('/me/permissions').pipe(
      map((list) => {
        this.states.set(Array.isArray(list) ? list : []);
        this.loadedState.set(true);
      }),
      catchError(() => {
        this.clear();
        return of(undefined);
      }),
    );
  }

  can(key: PermissionKey): boolean {
    return this.states().some((item) => item.permissionKey === key && item.isEnabled === true);
  }

  clear(): void {
    this.states.set([]);
    this.loadedState.set(false);
  }
}
