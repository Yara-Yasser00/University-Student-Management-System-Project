import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';
import { StudentContactUpdate, StudentDashboard, StudentExams, StudentProfile, StudentResults, StudentTranscript } from '../../models';

@Injectable({ providedIn: 'root' })
export class StudentService {
  private readonly api = inject(ApiClient);

  dashboard(): Observable<StudentDashboard> {
    return this.api.get<StudentDashboard>('/student/dashboard');
  }

  profile(): Observable<StudentProfile> {
    return this.api.get<StudentProfile>('/me/profile');
  }

  getStudentResults(): Observable<StudentResults> {
    return this.api.get<StudentResults>('/student/results');
  }

  getStudentExams(): Observable<StudentExams> {
    return this.api.get<StudentExams>('/student/exams');
  }

  getStudentTranscript(): Observable<StudentTranscript> {
    return this.api.get<StudentTranscript>('/student/transcript');
  }

  saveContact(contact: StudentContactUpdate): Observable<void> {
    return this.api.put<void>('/me/contact', contact);
  }
}
