import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';
import { DEMO_COLLEGES, demoAdminRecord, demoProfileByAdmin, isDemoRow, mergeAdminPage, mergeCollegePage, mergeCollegeRecord, mergeDashboard, mergeStatistics } from '../../core/demo-colleges/demo-colleges';
import {
  CollegeAdminCreate,
  CollegeAdminQuery,
  CollegeAdminRecord,
  CollegeAdminRow,
  CollegeAdminUpdate,
  CollegeLookup,
  Created,
  ApiError,
  DeanLookup,
  EntityStatus,
  PagedResult,
  PermissionChangeLogItem,
  PermissionChanges,
  TermLookup,
  UniversityCollegeCreate,
  UniversityCollegeRecord,
  UniversityCollegeRow,
  UniversityCollegeUpdate,
  UniversityDashboard,
  UniversityPermissions,
  UniversityStatistics,
} from '../../models';
import { FULL_LIST_SIZE } from '../college-admin/college-admin.service';

export const PERMISSION_LOG_SIZE = 30;

@Injectable({ providedIn: 'root' })
export class UniversityAdminService {
  private readonly api = inject(ApiClient);
  private readonly demo = inject(DEMO_COLLEGES);

  isSample(row: object): boolean {
    return isDemoRow(row);
  }

  dashboard(): Observable<UniversityDashboard> {
    const answer = this.api.get<UniversityDashboard>('/university/dashboard');
    if (!this.demo) return answer;
    return answer.pipe(map((dashboard) => mergeDashboard(dashboard, {})));
  }

  colleges(search = ''): Observable<PagedResult<UniversityCollegeRow>> {
    const answer = this.apiColleges(search);
    if (!this.demo) return answer;
    if (!search.trim()) return answer.pipe(map((page) => mergeCollegePage(page, page.items, '')));
    return forkJoin([answer, this.apiColleges('')]).pipe(map(([page, all]) => mergeCollegePage(page, all.items, search)));
  }

  college(collegeCode: string): Observable<UniversityCollegeRecord> {
    const answer = this.apiCollege(collegeCode);
    return this.demo ? answer.pipe(map(mergeCollegeRecord)) : answer;
  }

  private apiColleges(search: string): Observable<PagedResult<UniversityCollegeRow>> {
    return this.api.get<PagedResult<UniversityCollegeRow>>('/university/colleges', { search: search.trim() || null, pageSize: FULL_LIST_SIZE });
  }

  private apiCollege(collegeCode: string): Observable<UniversityCollegeRecord> {
    return this.api.get<UniversityCollegeRecord>(`/university/colleges/${encodeURIComponent(collegeCode)}`);
  }

  collegeInstructors(collegeCode: string): Observable<DeanLookup[]> {
    return this.api.get<DeanLookup[]>(`/university/colleges/${encodeURIComponent(collegeCode)}/instructors`);
  }

  createCollege(body: UniversityCollegeCreate): Observable<UniversityCollegeRecord> {
    return this.api.post<UniversityCollegeRecord>('/university/colleges', body);
  }

  updateCollege(collegeCode: string, body: UniversityCollegeUpdate): Observable<UniversityCollegeRecord> {
    return this.api.put<UniversityCollegeRecord>(`/university/colleges/${encodeURIComponent(collegeCode)}`, body);
  }

  setCollegeStatus(collegeCode: string, status: EntityStatus): Observable<void> {
    return this.api.post<void>(`/university/colleges/${encodeURIComponent(collegeCode)}/${status === 'Active' ? 'activate' : 'deactivate'}`);
  }

  admins(query: CollegeAdminQuery = {}): Observable<PagedResult<CollegeAdminRow>> {
    const answer = this.api.get<PagedResult<CollegeAdminRow>>('/university/college-admins', {
      search: query.search?.trim() || null,
      collegeCode: query.collegeCode || null,
      status: query.status || null,
      pageSize: FULL_LIST_SIZE,
    });
    if (!this.demo) return answer;
    return forkJoin([answer, this.apiColleges('')]).pipe(map(([page, colleges]) => mergeAdminPage(page, colleges.items, query)));
  }

  admin(adminID: string | number): Observable<CollegeAdminRecord> {
    if (this.demo && demoProfileByAdmin(adminID)) {
      return forkJoin([this.apiColleges(''), this.permissions()]).pipe(
        switchMap(([colleges, permissions]) => {
          const record = demoAdminRecord(adminID, colleges.items, permissions);
          const notFound: ApiError = { status: 404, code: 'not_found', message: 'College Admin not found.' };
          return record ? of(record) : throwError(() => notFound);
        }),
      );
    }
    return this.api.get<CollegeAdminRecord>(`/university/college-admins/${encodeURIComponent(String(adminID))}`);
  }

  createAdmin(body: CollegeAdminCreate): Observable<Created<CollegeAdminRecord>> {
    return this.api.post<Created<CollegeAdminRecord>>('/university/college-admins', body);
  }

  updateAdmin(adminID: number, body: CollegeAdminUpdate): Observable<CollegeAdminRecord> {
    return this.api.put<CollegeAdminRecord>(`/university/college-admins/${adminID}`, body);
  }

  setAdminStatus(adminID: number, status: EntityStatus): Observable<void> {
    return this.api.post<void>(`/university/college-admins/${adminID}/${status === 'Active' ? 'activate' : 'deactivate'}`);
  }

  collegeLookup(): Observable<CollegeLookup[]> {
    return this.api.get<CollegeLookup[]>('/lookups/colleges');
  }

  statistics(termID: number | null = null): Observable<UniversityStatistics> {
    const answer = this.api.get<UniversityStatistics>('/university/statistics', { termID });
    if (!this.demo) return answer;
    return forkJoin([answer, this.api.get<TermLookup[]>('/lookups/terms', { withResults: true }).pipe(catchError(() => of<TermLookup[]>([])))]).pipe(
      map(([stats, terms]) => mergeStatistics(stats, Math.max(0, terms.findIndex((term) => term.termID === stats.term.termID)))),
    );
  }

  permissions(): Observable<UniversityPermissions> {
    return this.api.get<UniversityPermissions>('/university/permissions');
  }

  savePermissions(body: PermissionChanges): Observable<UniversityPermissions> {
    return this.api.put<UniversityPermissions>('/university/permissions', body);
  }

  permissionChangeLog(): Observable<PagedResult<PermissionChangeLogItem>> {
    return this.api.get<PagedResult<PermissionChangeLogItem>>('/university/permissions/change-log', { page: 1, pageSize: PERMISSION_LOG_SIZE });
  }
}
