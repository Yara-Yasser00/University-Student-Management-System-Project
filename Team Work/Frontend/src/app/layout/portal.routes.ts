import { Type } from '@angular/core';
import { Route, Routes } from '@angular/router';
import { roleGuard } from '../core/auth/guards';
import { PlaceholderPage } from '../features/_placeholder/placeholder.page';
import { UserRole } from '../models';
import { NotFoundPage } from '../shared/not-found-page/not-found-page';
import { NAV_BY_ROLE } from './nav-config';
import { PortalShell } from './portal-shell';

const PAGES: Readonly<Record<string, () => Promise<Type<unknown>>>> = {
  '/student/dashboard': () => import('../features/student/dashboard/student-dashboard.page').then((m) => m.StudentDashboardPage),
  '/student/profile': () => import('../features/student/profile/student-profile.page').then((m) => m.StudentProfilePage),
  '/student/registration': () =>
    import('../features/student/registration/student-registration.page').then((m) => m.StudentRegistrationPage),
  '/student/registration-form': () =>
    import('../features/student/registration-form/student-registration-form.page').then((m) => m.StudentRegistrationFormPage),
  '/student/schedule': () => import('../features/student/schedule/student-schedule.page').then((m) => m.StudentSchedulePage),
  '/student/attendance': () => import('../features/student/attendance/student-attendance.page').then((m) => m.StudentAttendancePage),
  '/student/grades': () => import('../features/student/results/student-results.page').then((m) => m.StudentResultsPage),
  '/student/exams': () => import('../features/student/exams/student-exams.page').then((m) => m.StudentExamsPage),
  '/student/transcript': () => import('../features/student/transcript/student-transcript.page').then((m) => m.StudentTranscriptPage),
  '/instructor/dashboard': () => import('../features/instructor/dashboard/instructor-dashboard.page').then((m) => m.InstructorDashboardPage),
  '/instructor/profile': () => import('../features/instructor/profile/instructor-profile.page').then((m) => m.InstructorProfilePage),
  '/instructor/advising': () => import('../features/instructor/advising/instructor-advising.page').then((m) => m.InstructorAdvisingPage),
  '/instructor/courses': () => import('../features/instructor/courses/instructor-courses.page').then((m) => m.InstructorCoursesPage),
  '/instructor/schedule': () => import('../features/instructor/schedule/instructor-schedule.page').then((m) => m.InstructorSchedulePage),
  '/instructor/attendance': () => import('../features/instructor/attendance/instructor-attendance.page').then((m) => m.InstructorAttendancePage),
  '/instructor/grades': () => import('../features/instructor/grades/instructor-gradebook.page').then((m) => m.InstructorGradebookPage),
  '/admin/college/dashboard': () => import('../features/college-admin/dashboard/college-dashboard.page').then((m) => m.CollegeDashboardPage),
  '/admin/college/profile': () => import('../features/college-admin/profile/college-profile.page').then((m) => m.CollegeProfilePage),
  '/admin/college/students': () => import('../features/college-admin/students/college-students.page').then((m) => m.CollegeStudentsPage),
  '/admin/college/instructors': () => import('../features/college-admin/instructors/college-instructors.page').then((m) => m.CollegeInstructorsPage),
  '/admin/college/departments': () => import('../features/college-admin/departments/college-departments.page').then((m) => m.CollegeDepartmentsPage),
  '/admin/college/courses': () => import('../features/college-admin/courses/college-courses.page').then((m) => m.CollegeCoursesPage),
  '/admin/college/lecture-schedule': () => import('../features/college-admin/schedule/college-lecture-schedule.page').then((m) => m.CollegeLectureSchedulePage),
  '/admin/college/registration-period': () =>
    import('../features/college-admin/registration-period/college-registration-period.page').then((m) => m.CollegeRegistrationPeriodPage),
  '/admin/college/rules': () => import('../features/college-admin/rules/college-rules.page').then((m) => m.CollegeRulesPage),
  '/admin/college/exams': () => import('../features/college-admin/exams/college-exams.page').then((m) => m.CollegeExamsPage),
  '/admin/college/results': () => import('../features/college-admin/results/college-results.page').then((m) => m.CollegeResultsPage),
  '/admin/college/statistics': () => import('../features/college-admin/statistics/college-statistics.page').then((m) => m.CollegeStatisticsPage),
  '/admin/system/dashboard': () => import('../features/university-admin/dashboard/university-dashboard.page').then((m) => m.UniversityDashboardPage),
  '/admin/system/profile': () => import('../features/university-admin/profile/university-profile.page').then((m) => m.UniversityProfilePage),
  '/admin/system/colleges': () => import('../features/university-admin/colleges/university-colleges.page').then((m) => m.UniversityCollegesPage),
  '/admin/system/college-admins': () =>
    import('../features/university-admin/college-admins/university-college-admins.page').then((m) => m.UniversityCollegeAdminsPage),
  '/admin/system/statistics': () => import('../features/university-admin/statistics/university-statistics.page').then((m) => m.UniversityStatisticsPage),
  '/admin/system/permissions': () => import('../features/university-admin/permissions/university-permissions.page').then((m) => m.UniversityPermissionsPage),
};

const DETAIL_PAGES: Partial<Record<UserRole, Route[]>> = {
  Instructor: [
    { path: 'advising/:id', loadComponent: () => import('../features/instructor/advisee/instructor-advisee.page').then((m) => m.InstructorAdviseePage) },
    { path: 'courses/:id', loadComponent: () => import('../features/instructor/courses/details/instructor-course-details.page').then((m) => m.InstructorCourseDetailsPage) },
  ],
  CollegeAdmin: [
    { path: 'students/:id', loadComponent: () => import('../features/college-admin/students/college-student-record.page').then((m) => m.CollegeStudentRecordPage) },
    { path: 'instructors/:id', loadComponent: () => import('../features/college-admin/instructors/college-instructor-record.page').then((m) => m.CollegeInstructorRecordPage) },
    { path: 'departments/:id', loadComponent: () => import('../features/college-admin/departments/college-department-record.page').then((m) => m.CollegeDepartmentRecordPage) },
    { path: 'courses/:department', loadComponent: () => import('../features/college-admin/courses/college-department-courses.page').then((m) => m.CollegeDepartmentCoursesPage) },
    { path: 'results/:offeringID', loadComponent: () => import('../features/college-admin/results/college-result-detail.page').then((m) => m.CollegeResultDetailPage) },
    { path: 'courses/:department/:course', loadComponent: () => import('../features/college-admin/courses/college-course-record.page').then((m) => m.CollegeCourseRecordPage) },
  ],
  UniversityAdmin: [
    { path: 'colleges/:code', loadComponent: () => import('../features/university-admin/college-record/university-college-record.page').then((m) => m.UniversityCollegeRecordPage) },
    { path: 'college-admins/:id', loadComponent: () => import('../features/university-admin/admin-record/university-admin-record.page').then((m) => m.UniversityAdminRecordPage) },
  ],
};

function navRoutes(role: UserRole, prefix: string): Route[] {
  const pages: Route[] = NAV_BY_ROLE[role].map((item) => {
    const path = item.path.slice(prefix.length + 2);
    const load = PAGES[item.path];
    return load ? { path, loadComponent: load } : { path, component: PlaceholderPage, data: { title: item.label } };
  });
  return [...pages, ...(DETAIL_PAGES[role] ?? []), { path: '**', component: NotFoundPage }];
}

export const PORTAL_ROUTES: Routes = [
  {
    path: '',
    component: PortalShell,
    children: [
      { path: 'student', canMatch: [roleGuard('Student')], children: navRoutes('Student', 'student') },
      { path: 'instructor', canMatch: [roleGuard('Instructor')], children: navRoutes('Instructor', 'instructor') },
      { path: 'admin/college', canMatch: [roleGuard('CollegeAdmin')], children: navRoutes('CollegeAdmin', 'admin/college') },
      { path: 'admin/system', canMatch: [roleGuard('UniversityAdmin')], children: navRoutes('UniversityAdmin', 'admin/system') },
      { path: '**', component: NotFoundPage },
    ],
  },
];
