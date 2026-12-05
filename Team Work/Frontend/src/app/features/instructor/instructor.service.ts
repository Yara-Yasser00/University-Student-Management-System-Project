import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';
import {
  AdviseeList,
  AdviseeRecord,
  AdvisorDecisionRequest,
  AdvisorDecisionResult,
  ClassSessionList,
  Gradebook,
  InstructorAttendanceCourses,
  InstructorContactUpdate,
  SaveAttendanceRequest,
  SaveGradebookRequest,
  SessionRoster,
  SubmitGradebookResult,
  InstructorCourseDetails,
  InstructorCourseList,
  InstructorDashboard,
  InstructorScheduleView,
  InstructorProfile,
  RegistrationForm,
} from '../../models';

@Injectable({ providedIn: 'root' })
export class InstructorService {
  private readonly api = inject(ApiClient);

  dashboard(): Observable<InstructorDashboard> {
    return this.api.get<InstructorDashboard>('/instructor/dashboard');
  }

  profile(): Observable<InstructorProfile> {
    return this.api.get<InstructorProfile>('/me/profile');
  }

  saveContact(contact: InstructorContactUpdate): Observable<void> {
    return this.api.put<void>('/me/contact', contact);
  }

  advisees(): Observable<AdviseeList> {
    return this.api.get<AdviseeList>('/instructor/advisees');
  }

  advisee(studentID: string): Observable<AdviseeRecord> {
    return this.api.get<AdviseeRecord>(`/instructor/advisees/${encodeURIComponent(studentID)}`);
  }

  adviseeForm(studentID: number): Observable<RegistrationForm> {
    return this.api.get<RegistrationForm>(`/instructor/advisees/${studentID}/registration-form`);
  }

  decide(studentID: number, body: AdvisorDecisionRequest): Observable<AdvisorDecisionResult> {
    return this.api.post<AdvisorDecisionResult>(`/instructor/advisees/${studentID}/registration-form/decision`, body);
  }

  courses(): Observable<InstructorCourseList> {
    return this.api.get<InstructorCourseList>('/instructor/courses');
  }

  course(offeringID: string): Observable<InstructorCourseDetails> {
    return this.api.get<InstructorCourseDetails>(`/instructor/courses/${encodeURIComponent(offeringID)}`);
  }

  schedule(): Observable<InstructorScheduleView> {
    return this.api.get<InstructorScheduleView>('/instructor/schedule');
  }

  attendanceCourses(): Observable<InstructorAttendanceCourses> {
    return this.api.get<InstructorAttendanceCourses>('/instructor/attendance/courses');
  }

  sessions(offeringID: number, groupID: number | null): Observable<ClassSessionList> {
    return this.api.get<ClassSessionList>(`/instructor/offerings/${offeringID}/sessions`, { groupID });
  }

  sessionRoster(sessionID: number): Observable<SessionRoster> {
    return this.api.get<SessionRoster>(`/instructor/sessions/${sessionID}/roster`);
  }

  saveAttendance(sessionID: number, body: SaveAttendanceRequest): Observable<SessionRoster> {
    return this.api.put<SessionRoster>(`/instructor/sessions/${sessionID}/attendance`, body);
  }

  gradebook(offeringID: number): Observable<Gradebook> {
    return this.api.get<Gradebook>(`/instructor/offerings/${offeringID}/gradebook`);
  }

  saveGradebook(offeringID: number, body: SaveGradebookRequest): Observable<Gradebook> {
    return this.api.put<Gradebook>(`/instructor/offerings/${offeringID}/gradebook`, body);
  }

  submitGradebook(offeringID: number): Observable<SubmitGradebookResult> {
    return this.api.post<SubmitGradebookResult>(`/instructor/offerings/${offeringID}/gradebook/submit`);
  }
}
