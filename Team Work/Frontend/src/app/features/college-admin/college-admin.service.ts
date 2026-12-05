import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';
import {
  AdminContactUpdate,
  CollegeCourseQuery,
  CollegeCourseRecord,
  CollegeCourseRow,
  CollegeCourseSummary,
  CollegeCourseWrite,
  CollegeDepartmentCreate,
  CollegeDepartmentRecord,
  CollegeDepartmentRow,
  CollegeDepartmentUpdate,
  CourseLookup,
  CollegeAdminProfile,
  CollegeDashboard,
  CollegeDepartmentOption,
  CollegeInstructorCreate,
  CollegeInstructorRecord,
  CollegeInstructorRow,
  CollegeInstructorUpdate,
  CollegeStudentCreate,
  CollegeStudentQuery,
  CollegeStudentRecord,
  CollegeStudentRow,
  CollegeStudentUpdate,
  Created,
  EntityStatus,
  InstructorLookup,
  PagedResult,
  AcademicLevel,
  CollegeRegistrationPeriod,
  CollegeRules,
  CollegeRulesUpdate,
  CollegeSchedule,
  RegistrationPeriodUpdate,
  RoomLookup,
  ScheduleGroup,
  ScheduleGroupCreate,
  ScheduleGroupUpdate,
  ScheduleOffering,
  ScheduleOfferingCreate,
  ScheduleOfferingUpdate,
  SchedulePublished,
  TeachingAssistantLookup,
  CollegeExam,
  CollegeExamCreate,
  CollegeExamUpdate,
  CollegeExams,
  CollegeResultDetail,
  CollegeResults,
  CollegeStatistics,
  ExamSeatsAssigned,
  ExamType,
  ExamsPublished,
  GradeCorrectionRequest,
  OfferingLookup,
  ResultStatus,
  TermLookup,
} from '../../models';

export const FULL_LIST_SIZE = 200;

@Injectable({ providedIn: 'root' })
export class CollegeAdminService {
  private readonly api = inject(ApiClient);

  dashboard(): Observable<CollegeDashboard> {
    return this.api.get<CollegeDashboard>('/college/dashboard');
  }

  profile(): Observable<CollegeAdminProfile> {
    return this.api.get<CollegeAdminProfile>('/me/profile');
  }

  saveContact(contact: AdminContactUpdate): Observable<void> {
    return this.api.put<void>('/me/contact', contact);
  }

  students(query: CollegeStudentQuery): Observable<PagedResult<CollegeStudentRow>> {
    return this.api.get<PagedResult<CollegeStudentRow>>('/college/students', {
      search: query.search?.trim() || null,
      level: query.level || null,
      departmentID: query.general ? null : query.departmentID,
      general: query.general ? true : null,
      status: query.status || null,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  student(studentID: string | number): Observable<CollegeStudentRecord> {
    return this.api.get<CollegeStudentRecord>(`/college/students/${encodeURIComponent(String(studentID))}`);
  }

  createStudent(body: CollegeStudentCreate): Observable<Created<CollegeStudentRecord>> {
    return this.api.post<Created<CollegeStudentRecord>>('/college/students', body);
  }

  updateStudent(studentID: number, body: CollegeStudentUpdate): Observable<CollegeStudentRecord> {
    return this.api.put<CollegeStudentRecord>(`/college/students/${studentID}`, body);
  }

  setStudentStatus(studentID: number, status: EntityStatus): Observable<void> {
    return this.api.post<void>(`/college/students/${studentID}/${status === 'Active' ? 'activate' : 'deactivate'}`);
  }

  instructors(query: { search?: string; departmentID?: number | null }): Observable<PagedResult<CollegeInstructorRow>> {
    return this.api.get<PagedResult<CollegeInstructorRow>>('/college/instructors', {
      search: query.search?.trim() || null,
      departmentID: query.departmentID ?? null,
      pageSize: FULL_LIST_SIZE,
    });
  }

  instructor(staffID: string | number): Observable<CollegeInstructorRecord> {
    return this.api.get<CollegeInstructorRecord>(`/college/instructors/${encodeURIComponent(String(staffID))}`);
  }

  createInstructor(body: CollegeInstructorCreate): Observable<Created<CollegeInstructorRecord>> {
    return this.api.post<Created<CollegeInstructorRecord>>('/college/instructors', body);
  }

  updateInstructor(staffID: number, body: CollegeInstructorUpdate): Observable<CollegeInstructorRecord> {
    return this.api.put<CollegeInstructorRecord>(`/college/instructors/${staffID}`, body);
  }

  setInstructorStatus(staffID: number, status: EntityStatus): Observable<void> {
    return this.api.post<void>(`/college/instructors/${staffID}/${status === 'Active' ? 'activate' : 'deactivate'}`);
  }

  instructorLookup(): Observable<InstructorLookup[]> {
    return this.api.get<InstructorLookup[]>('/college/lookups/instructors');
  }

  departments(): Observable<CollegeDepartmentOption[]> {
    return this.api.get<PagedResult<CollegeDepartmentOption>>('/college/departments', { pageSize: FULL_LIST_SIZE }).pipe(map((result) => result.items));
  }

  departmentList(search = ''): Observable<PagedResult<CollegeDepartmentRow>> {
    return this.api.get<PagedResult<CollegeDepartmentRow>>('/college/departments', { search: search.trim() || null, pageSize: FULL_LIST_SIZE });
  }

  department(departmentID: string | number): Observable<CollegeDepartmentRecord> {
    return this.api.get<CollegeDepartmentRecord>(`/college/departments/${encodeURIComponent(String(departmentID))}`);
  }

  createDepartment(body: CollegeDepartmentCreate): Observable<CollegeDepartmentRecord> {
    return this.api.post<CollegeDepartmentRecord>('/college/departments', body);
  }

  updateDepartment(departmentID: number, body: CollegeDepartmentUpdate): Observable<CollegeDepartmentRecord> {
    return this.api.put<CollegeDepartmentRecord>(`/college/departments/${departmentID}`, body);
  }

  setDepartmentStatus(departmentID: number, status: EntityStatus): Observable<void> {
    return this.api.post<void>(`/college/departments/${departmentID}/${status === 'Active' ? 'activate' : 'deactivate'}`);
  }

  courseSummary(): Observable<CollegeCourseSummary> {
    return this.api.get<CollegeCourseSummary>('/college/courses/summary');
  }

  departmentCourses(departmentID: number, query: CollegeCourseQuery): Observable<PagedResult<CollegeCourseRow>> {
    return this.api.get<PagedResult<CollegeCourseRow>>(`/college/departments/${departmentID}/courses`, this.courseParams(query));
  }

  generalCourses(query: CollegeCourseQuery): Observable<PagedResult<CollegeCourseRow>> {
    return this.api.get<PagedResult<CollegeCourseRow>>('/college/courses', { general: true, ...this.courseParams(query) });
  }

  course(courseID: string | number): Observable<CollegeCourseRecord> {
    return this.api.get<CollegeCourseRecord>(`/college/courses/${encodeURIComponent(String(courseID))}`);
  }

  createCourse(body: CollegeCourseWrite): Observable<CollegeCourseRecord> {
    return this.api.post<CollegeCourseRecord>('/college/courses', body);
  }

  updateCourse(courseID: number, body: CollegeCourseWrite): Observable<CollegeCourseRecord> {
    return this.api.put<CollegeCourseRecord>(`/college/courses/${courseID}`, body);
  }

  setCourseStatus(courseID: number, status: EntityStatus): Observable<void> {
    return this.api.post<void>(`/college/courses/${courseID}/${status === 'Active' ? 'activate' : 'deactivate'}`);
  }

  courseLookup(): Observable<CourseLookup[]> {
    return this.api.get<CourseLookup[]>('/college/lookups/courses');
  }

  schedule(level: AcademicLevel): Observable<CollegeSchedule> {
    return this.api.get<CollegeSchedule>('/college/schedule', { level });
  }

  createOffering(body: ScheduleOfferingCreate): Observable<ScheduleOffering> {
    return this.api.post<ScheduleOffering>('/college/schedule/offerings', body);
  }

  updateOffering(offeringID: number, body: ScheduleOfferingUpdate): Observable<ScheduleOffering> {
    return this.api.put<ScheduleOffering>(`/college/schedule/offerings/${offeringID}`, body);
  }

  createGroup(body: ScheduleGroupCreate): Observable<ScheduleGroup> {
    return this.api.post<ScheduleGroup>('/college/schedule/groups', body);
  }

  updateGroup(groupID: number, body: ScheduleGroupUpdate): Observable<ScheduleGroup> {
    return this.api.put<ScheduleGroup>(`/college/schedule/groups/${groupID}`, body);
  }

  deleteGroup(groupID: number): Observable<void> {
    return this.api.delete<void>(`/college/schedule/groups/${groupID}`);
  }

  publishSchedule(level: AcademicLevel): Observable<SchedulePublished> {
    return this.api.post<SchedulePublished>(`/college/schedule/publish?level=${encodeURIComponent(level)}`);
  }

  rooms(): Observable<RoomLookup[]> {
    return this.api.get<RoomLookup[]>('/lookups/rooms');
  }

  teachingAssistants(): Observable<TeachingAssistantLookup[]> {
    return this.api.get<TeachingAssistantLookup[]>('/college/lookups/teaching-assistants');
  }

  registrationPeriod(): Observable<CollegeRegistrationPeriod> {
    return this.api.get<CollegeRegistrationPeriod>('/college/registration-period');
  }

  saveRegistrationPeriod(body: RegistrationPeriodUpdate): Observable<CollegeRegistrationPeriod> {
    return this.api.put<CollegeRegistrationPeriod>('/college/registration-period', body);
  }

  overrideRegistration(action: 'close-now' | 'reopen' | 'use-dates'): Observable<void> {
    return this.api.post<void>(`/college/registration-period/${action}`);
  }

  rules(): Observable<CollegeRules> {
    return this.api.get<CollegeRules>('/college/rules');
  }

  saveRules(body: CollegeRulesUpdate): Observable<CollegeRules> {
    return this.api.put<CollegeRules>('/college/rules', body);
  }

  exams(type: ExamType, level: AcademicLevel | '' = ''): Observable<CollegeExams> {
    return this.api.get<CollegeExams>('/college/exams', { type, level: level || null });
  }

  createExam(body: CollegeExamCreate): Observable<CollegeExam> {
    return this.api.post<CollegeExam>('/college/exams', body);
  }

  updateExam(examID: number, body: CollegeExamUpdate): Observable<CollegeExam> {
    return this.api.put<CollegeExam>(`/college/exams/${examID}`, body);
  }

  assignSeats(type: ExamType, examIDs: number[]): Observable<ExamSeatsAssigned> {
    return this.api.post<ExamSeatsAssigned>(`/college/exams/seats?type=${encodeURIComponent(type)}`, { examIDs });
  }

  publishExams(type: ExamType): Observable<ExamsPublished> {
    return this.api.post<ExamsPublished>(`/college/exams/publish?type=${encodeURIComponent(type)}`);
  }

  offeringLookup(): Observable<OfferingLookup[]> {
    return this.api.get<OfferingLookup[]>('/college/lookups/offerings');
  }

  results(level: AcademicLevel | '' = '', status: ResultStatus | '' = ''): Observable<CollegeResults> {
    return this.api.get<CollegeResults>('/college/results', { level: level || null, status: status || null });
  }

  resultDetail(offeringID: string | number): Observable<CollegeResultDetail> {
    return this.api.get<CollegeResultDetail>(`/college/results/${encodeURIComponent(String(offeringID))}`);
  }

  approveResults(offeringID: number): Observable<CollegeResultDetail> {
    return this.api.post<CollegeResultDetail>(`/college/results/${offeringID}/approve`);
  }

  returnResults(offeringID: number, reason: string): Observable<CollegeResultDetail> {
    return this.api.post<CollegeResultDetail>(`/college/results/${offeringID}/return`, { reason });
  }

  publishResults(offeringID: number): Observable<CollegeResultDetail> {
    return this.api.post<CollegeResultDetail>(`/college/results/${offeringID}/publish`);
  }

  correctMarks(offeringID: number, body: GradeCorrectionRequest): Observable<CollegeResultDetail> {
    return this.api.post<CollegeResultDetail>(`/college/results/${offeringID}/corrections`, body);
  }

  statistics(termID: number | null = null): Observable<CollegeStatistics> {
    return this.api.get<CollegeStatistics>('/college/statistics', { termID });
  }

  termsWithResults(): Observable<TermLookup[]> {
    return this.api.get<TermLookup[]>('/lookups/terms', { withResults: true });
  }

  private courseParams(query: CollegeCourseQuery) {
    return { search: query.search?.trim() || null, level: query.level || null, pageSize: FULL_LIST_SIZE };
  }
}
