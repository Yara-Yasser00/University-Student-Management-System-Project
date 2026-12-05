import { UNIVERSITY_FORBIDDEN, UniversityRenderOptions, renderUniversityPage } from '../university-admin.testing';
import { UniversityCollegeRecordPage } from './university-college-record.page';

describe('UniversityCollegeRecordPage', () => {
  const render = (code: string, prepare?: UniversityRenderOptions['prepare']) => renderUniversityPage(UniversityCollegeRecordPage, { params: { code }, prepare });
  const departmentRows = (page: ReturnType<typeof render>) => page.all('[data-testid^="row-department-"]').map((row) => [row.querySelector('strong')?.textContent, row.querySelector('.uni-dept-count')?.textContent]);

  it('EDU: General Division first, the departments and the API total line', () => {
    const page = render('EDU');
    expect(departmentRows(page)).toEqual([
      ['General Division', '1,840'], ['General Education', '850'], ['Basic Education (Primary)', '351'], ['Early Childhood (Kindergarten)', '240'], ['Physical Education', '139'],
    ]);
    expect(page.text('text-division-total')).toBe('General Division (Freshman and Sophomore) + departments (Junior and Senior) = 3,420 students');
    expect(page.strip()[0]).toEqual(['Dean', 'Not assigned']);
    expect(page.id('notice-no-admin')).toBeNull();
  });

  it('FCAI is read from the College Admin mock: General Division first, the parts add up to the total', () => {
    const page = render('FCAI');
    const rows = departmentRows(page);
    expect(rows[0][0]).toBe('General Division');
    const sum = rows.reduce((total, row) => total + Number(row[1]!.replace(/,/g, '')), 0);
    expect(page.text('text-division-total')).toContain(`= ${sum.toLocaleString('en-US')} students`);
    expect(page.element.textContent).not.toContain('Specialization');
  });

  it('TH: no admin notice, no registration period, the term rows', () => {
    const page = render('TH');
    expect(page.id('notice-no-admin')).not.toBeNull();
    page.click('button-open-admins');
    expect(page.navigated).toEqual(['/admin/system/college-admins']);
    expect(page.text('term-registration')).toContain('No registration period set');
    expect(page.text('term-lecture-schedule')).toContain('2 levels unpublished');
    expect(page.text('term-exam-timetable')).toContain('Not yet published');
    expect(page.text('term-results')).toContain('1 course awaiting approval');
  });

  it('no dean, and no success rate, show their empty texts', () => {
    const page = render('SCI', (api) => api.changes.push({ pattern: /^\/university\/colleges\/SCI$/, change: (body) => ({ ...body, deanName: null, successRate: null }) }));
    expect(page.strip()[0]).toEqual(['Dean', 'Not assigned']);
    expect(page.text('text-success-empty')).toBe('No published results yet');
  });

  it('an unknown code shows "College not found" with the way back', () => {
    const page = render('XYZ');
    expect(page.text('panel-college-not-found')).toContain('College not found');
    page.click('button-back-colleges');
    expect(page.navigated).toEqual(['/admin/system/colleges']);
  });

  it('shows the error with Try again', () => {
    const page = render('EDU', (api) => api.fail(/^\/university\/colleges\/EDU$/));
    expect(page.id('text-college-record-error')).not.toBeNull();
    page.api.clear();
    page.click('button-college-record-retry');
    expect(page.id('panel-students-by-department')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    expect(render('EDU', (api) => api.fail(/^\/university\/colleges\/EDU$/, UNIVERSITY_FORBIDDEN)).text('text-college-record-error')).toBe('University Admins only.');
  });
});
