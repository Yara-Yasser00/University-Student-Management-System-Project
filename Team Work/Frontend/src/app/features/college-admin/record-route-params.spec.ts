import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UniversityAdminRecordPage } from '../university-admin/admin-record/university-admin-record.page';
import { UniversityCollegeRecordPage } from '../university-admin/college-record/university-college-record.page';
import { renderUniversityPage } from '../university-admin/university-admin.testing';
import { renderCollegePage } from './college-admin.testing';
import { CollegeCourseRecordPage } from './courses/college-course-record.page';
import { CollegeDepartmentCoursesPage } from './courses/college-department-courses.page';
import { CollegeDepartmentRecordPage } from './departments/college-department-record.page';
import { CollegeInstructorRecordPage } from './instructors/college-instructor-record.page';
import { CollegeResultDetailPage } from './results/college-result-detail.page';
import { CollegeStudentRecordPage } from './students/college-student-record.page';

describe('F9 (A2): record pages reload when the route parameter changes', () => {
  const gets = (page: { api: { calls: { method: string; path: string }[] } }) => page.api.calls.filter((call) => call.method === 'GET').map((call) => call.path);

  const cases: [string, Type<unknown>, Record<string, string>, Record<string, string>, string][] = [
    ['Result detail', CollegeResultDetailPage, { offeringID: '220' }, { offeringID: '221' }, '/college/results/221'],
    ['Student record', CollegeStudentRecordPage, { id: '1' }, { id: '2' }, '/college/students/2'],
    ['Instructor record', CollegeInstructorRecordPage, { id: '101' }, { id: '102' }, '/college/instructors/102'],
    ['Department record', CollegeDepartmentRecordPage, { id: '2' }, { id: '3' }, '/college/departments/3'],
    ['Course record', CollegeCourseRecordPage, { department: '2', course: '4' }, { department: '2', course: '5' }, '/college/courses/5'],
    ['Department courses', CollegeDepartmentCoursesPage, { department: '2' }, { department: '3' }, '/college/departments/3/courses'],
  ];

  it.each(cases)('%s: a new parameter on the same instance sends a new request', (_name, component, first, second, path) => {
    TestBed.resetTestingModule();
    const page = renderCollegePage(component, { params: first });
    const instance = page.fixture.componentInstance;
    expect(gets(page)).not.toContain(path);
    page.setParams(second);
    expect(page.fixture.componentInstance).toBe(instance);
    expect(gets(page)).toContain(path);
  });

  it('Result detail: the page shows the new record, not the old one', () => {
    TestBed.resetTestingModule();
    const page = renderCollegePage(CollegeResultDetailPage, { params: { offeringID: '220' } });
    expect(page.element.querySelector('.page-header h1')?.textContent).toContain('AI 220');
    page.setParams({ offeringID: '999999' });
    expect(page.element.querySelector('.page-header h1')?.textContent ?? '').not.toContain('AI 220');
  });

  it('University Admin College record: FCAI then another college sends a new request', () => {
    TestBed.resetTestingModule();
    const page = renderUniversityPage(UniversityCollegeRecordPage, { params: { code: 'FCAI' } });
    expect(gets(page)).toContain('/university/colleges/FCAI');
    page.setParams({ code: 'EDU' });
    expect(gets(page)).toContain('/university/colleges/EDU');
  });

  it('University Admin admin record: a new id sends a new request', () => {
    TestBed.resetTestingModule();
    const page = renderUniversityPage(UniversityAdminRecordPage, { params: { id: '202' } });
    const before = gets(page).length;
    page.setParams({ id: '203' });
    expect(gets(page).length).toBeGreaterThan(before);
  });
});
