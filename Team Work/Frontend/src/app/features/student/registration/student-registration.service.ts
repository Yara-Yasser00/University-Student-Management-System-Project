import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClient } from '../../../core/api/api-client';
import { AddEnrollmentRequest, RegistrationForm, RegistrationSaveResult, RegistrationView } from '../../../models';

@Injectable({ providedIn: 'root' })
export class StudentRegistrationService {
  private readonly api = inject(ApiClient);

  get(): Observable<RegistrationView> {
    return this.api.get<RegistrationView>('/student/registration');
  }

  add(offeringID: number, groupID?: number | null): Observable<void> {
    const body: AddEnrollmentRequest = groupID === null || groupID === undefined ? { offeringID } : { offeringID, groupID };
    return this.api.post<unknown>('/student/registration/enrollments', body).pipe(map(() => undefined));
  }

  remove(enrollmentID: number): Observable<void> {
    return this.api.delete<unknown>(`/student/registration/enrollments/${enrollmentID}`).pipe(map(() => undefined));
  }

  changeGroup(enrollmentID: number, groupID: number): Observable<void> {
    return this.api.put<unknown>(`/student/registration/enrollments/${enrollmentID}/group`, { groupID }).pipe(map(() => undefined));
  }

  save(): Observable<RegistrationSaveResult> {
    return this.api.post<RegistrationSaveResult>('/student/registration/save');
  }

  getRegistrationForm(): Observable<RegistrationForm> {
    return this.api.get<RegistrationForm>('/student/registration-form');
  }
}
