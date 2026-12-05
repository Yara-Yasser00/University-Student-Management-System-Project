import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import { AttendanceView } from '../../../models';

@Injectable({ providedIn: 'root' })
export class StudentAttendanceService {
  private readonly api = inject(ApiClient);

  get(): Observable<AttendanceView> {
    return this.api.get<AttendanceView>('/student/attendance');
  }
}
