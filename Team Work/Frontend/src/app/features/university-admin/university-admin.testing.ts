import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEMO_COLLEGES } from '../../core/demo-colleges/demo-colleges';
import { resetMockUniversity } from '../college-admin/testing/mock-university-data';
import { ApiError } from '../../models';
import { FakeCollegeApi, renderCollegePage } from '../college-admin/college-admin.testing';

export const UNIVERSITY_ADMIN = 'ADM-UNI-001';
export const UNIVERSITY_FORBIDDEN: Partial<ApiError> = { status: 403, code: 'forbidden', message: 'University Admins only.' };

export interface UniversityRenderOptions {
  params?: Record<string, string>;
  prepare?: (api: FakeCollegeApi) => void;
}

export function renderUniversityPage<T>(component: Type<T>, options: UniversityRenderOptions = {}) {
  return renderCollegePage(component, {
    loginID: UNIVERSITY_ADMIN,
    params: options.params,
    prepare: (api) => {
      resetMockUniversity();
      TestBed.configureTestingModule({ providers: [{ provide: DEMO_COLLEGES, useValue: false }] });
      options.prepare?.(api);
    },
  });
}
