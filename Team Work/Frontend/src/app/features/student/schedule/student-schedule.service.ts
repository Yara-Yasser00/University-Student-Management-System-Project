import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import { ScheduleView } from '../../../models';

@Injectable({ providedIn: 'root' })
export class StudentScheduleService {
  private readonly api = inject(ApiClient);

  get(): Observable<ScheduleView> {
    return this.api.get<ScheduleView>('/student/schedule');
  }
}
