import { universityState } from '../../college-admin/testing/mock-university-data';
import { UNIVERSITY_FORBIDDEN, UniversityRenderOptions, renderUniversityPage } from '../university-admin.testing';
import { UniversityAdminRecordPage } from './university-admin-record.page';

describe('UniversityAdminRecordPage', () => {
  const render = (id: string, prepare?: UniversityRenderOptions['prepare']) => renderUniversityPage(UniversityAdminRecordPage, { params: { id }, prepare });

  it('shows the heading, the info strip and the assigned college', () => {
    const page = render('203');
    expect(page.element.querySelector('.page-header h1')?.textContent).toBe('Mohamed Fathy');
    expect(page.element.querySelector('.page-header')?.textContent).toContain('College Admin · ADM-EDU-004');
    expect(page.element.querySelector('.page-header')?.textContent).toContain('Faculty of Education');
    expect(page.strip()).toEqual([
      ['Admin ID', 'ADM-EDU-004'], ['Arabic Name', 'محمد فتحي'], ['University Email', 'mohamed.fathy@hurghada.edu'], ['Mobile', '+20 100 417 2290'],
      ['Account created', '15 Feb 2022'], ['Last sign-in', 'Today, 08:40'], ['Status', 'Active'],
    ]);
    expect(page.text('text-admin-dean')).toBe('Dean: Not assigned');
    expect(page.text('panel-assigned-college')).toContain('3,420');
    page.click('button-open-college');
    page.click('button-back-admin-list');
    expect(page.navigated).toEqual(['/admin/system/colleges/EDU', '/admin/system/college-admins']);
  });

  it('shows the permissions ring and summary; Manage opens Permissions', () => {
    const page = render('202');
    expect(page.text('text-permissions-summary')).toMatch(/^\d+ of \d+ College Admin permissions are on$/);
    expect(page.text('panel-admin-permissions')).toContain('Permissions apply to every College Admin in the university.');
    expect(page.id('panel-admin-permissions')!.querySelector('app-ring')).not.toBeNull();
    page.click('button-manage-permissions');
    expect(page.navigated).toEqual(['/admin/system/permissions']);
  });

  it('Recent activity: at most 5 rows, newest first, the three sentences only', () => {
    const page = render('202');
    const rows = page.all('[data-testid^="row-activity-"]').map((row) => row.querySelector('strong')?.textContent);
    expect(rows).toEqual(['Published results for IS 330', 'Approved results for CS 340', 'Corrected grades for MTH 101', 'Published results for STA 201', 'Published results for MTH 101']);
    expect(page.all('[data-testid^="row-activity-"]')[0].querySelector('span')?.textContent).toMatch(/^\d{2} [A-Z][a-z]{2} \d{4}, 14:30$/);
  });

  it('"No recent activity." and "Dean: Not assigned"', () => {
    const page = render('206', () => (universityState.colleges.find((item) => item.collegeCode === 'TH')!.deanStaffID = null));
    expect(page.text('text-activity-empty')).toBe('No recent activity.');
    expect(page.text('text-admin-dean')).toBe('Dean: Not assigned');
  });

  it('an unknown id shows "College Admin not found" with the way back', () => {
    const page = render('9999');
    expect(page.text('panel-admin-not-found')).toContain('College Admin not found');
    page.click('button-back-admins');
    expect(page.navigated).toEqual(['/admin/system/college-admins']);
  });

  it('shows the error with Try again', () => {
    const page = render('203', (api) => api.fail(/^\/university\/college-admins\/203$/));
    expect(page.id('text-admin-record-error')).not.toBeNull();
    page.api.clear();
    page.click('button-admin-record-retry');
    expect(page.id('panel-assigned-college')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    expect(render('203', (api) => api.fail(/^\/university\/college-admins\/203$/, UNIVERSITY_FORBIDDEN)).text('text-admin-record-error')).toBe('University Admins only.');
  });
});
