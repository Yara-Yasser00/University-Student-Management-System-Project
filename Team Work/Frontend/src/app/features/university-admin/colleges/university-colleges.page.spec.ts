import { universityState } from '../../college-admin/testing/mock-university-data';
import { DEAN_MESSAGE, YEAR_MESSAGE, codeTakenMessage } from '../../college-admin/testing/mock-university.handlers';
import { UNIVERSITY_FORBIDDEN, UniversityRenderOptions, renderUniversityPage } from '../university-admin.testing';
import { COLLEGE_REQUIRED_MESSAGE } from './college-form-dialog';
import { UniversityCollegesPage } from './university-colleges.page';

const cells = (row: Element | null) => [...row!.querySelectorAll('td')].map((cell) => cell.textContent?.trim());

describe('UniversityCollegesPage', () => {
  const render = (options: UniversityRenderOptions = {}) => renderUniversityPage(UniversityCollegesPage, options);
  const lastQuery = (api: ReturnType<typeof render>['api']) => api.callsTo('GET', '/university/colleges').at(-1)!.query;

  it('lists the five colleges (pageSize 200, no pager) with the API count', () => {
    const { all, text, api, element } = render();
    expect(lastQuery(api)).toEqual({ pageSize: '200' });
    expect(text('text-college-count')).toBe('5 colleges');
    expect(all('th').map((th) => th.textContent)).toEqual(['College', 'Dean', 'College Admin', 'Departments', 'Students', 'Status', 'Actions']);
    expect(cells(element.querySelector('[data-testid="row-college-EDU"]')).slice(0, 5)).toEqual(['Faculty of EducationEDU', '—', 'Mohamed Fathy', '4', '3,420']);
    expect(text('text-admin-TH')).toBe('Not assigned');
    expect(element.querySelector('[data-testid="text-admin-TH"] .uni-missing')).not.toBeNull();
  });

  it('a college with no dean shows "—"', () => {
    const { text } = render({ prepare: () => (universityState.colleges.find((item) => item.collegeCode === 'ALS')!.deanStaffID = null) });
    expect(text('text-dean-ALS')).toBe('—');
  });

  it('sends the search to the API; the empty state', () => {
    const { type, api, text, element } = render();
    type('input-college-search', 'science');
    expect(lastQuery(api)).toEqual({ search: 'science', pageSize: '200' });
    expect(text('text-college-count')).toBe('1 colleges');
    type('input-college-search', 'nothing-like-this');
    expect(element.querySelector('app-empty-state')?.textContent).toContain('No colleges match your search');
  });

  it('View opens the college record', () => {
    const { click, navigated } = render();
    click('button-view-college-SCI');
    expect(navigated).toEqual(['/admin/system/colleges/SCI']);
  });

  it('Add college: no Dean field, the admin options, the page check under the empty fields', () => {
    const { click, id, options, text, api } = render();
    click('button-add-college');
    expect(id('select-college-dean')).toBeNull();
    expect(id('input-college-code')).not.toBeNull();
    expect(options('select-college-admin')[0]).toEqual(['', 'Not assigned']);
    expect(options('select-college-admin')).toContainEqual(['203', 'Mohamed Fathy · currently EDU']);
    expect(options('select-college-admin').some((option) => option[1]?.startsWith('Yasser Amin'))).toBe(false);
    expect(text('dialog-college-form')).toContain('Each college has one active College Admin. Choosing an admin who manages another college moves them to this college.');
    click('button-save-college');
    expect(COLLEGE_REQUIRED_MESSAGE).toBe('English name, Arabic name and code are required.');
    expect(text('error-nameEn')).toBe(COLLEGE_REQUIRED_MESSAGE);
    expect(text('error-nameAr')).toBe(COLLEGE_REQUIRED_MESSAGE);
    expect(text('error-collegeCode')).toBe(COLLEGE_REQUIRED_MESSAGE);
    expect(text('dialog-college-form')).not.toContain('dean are required');
    expect(api.callsTo('POST', '/university/colleges').length).toBe(0);
  });

  it('F9 (A5): with the name and code only, the page asks for the Arabic name and sends nothing', () => {
    const { click, type, text, id, api } = render();
    click('button-add-college');
    type('input-college-name-en', 'Faculty of Medicine');
    type('input-college-code', 'med');
    click('button-save-college');
    expect(text('error-nameAr')).toBe(COLLEGE_REQUIRED_MESSAGE);
    expect(id('error-nameEn')).toBeNull();
    expect(id('error-collegeCode')).toBeNull();
    expect(api.callsTo('POST', '/university/colleges').length).toBe(0);
  });

  it('Add college sends the POST body, shows each API sentence under its field, then saves and reloads', () => {
    const { click, type, select, text, api, id } = render();
    click('button-add-college');
    type('input-college-name-en', 'Faculty of Medicine');
    type('input-college-name-ar', 'كلية الطب');
    type('input-college-code', 'edu');
    type('input-college-established', '20x6');
    click('button-save-college');
    expect(api.callsTo('POST', '/university/colleges')[0].body).toEqual({ collegeCode: 'EDU', nameEn: 'Faculty of Medicine', nameAr: 'كلية الطب', establishedYear: null, adminID: null });
    expect(text('error-establishedYear')).toBe(YEAR_MESSAGE);
    expect(text('error-collegeCode')).toBe(codeTakenMessage('EDU'));
    type('input-college-name-ar', 'كلية الطب');
    type('input-college-code', 'med');
    type('input-college-established', '2026');
    select('select-college-admin', '205');
    click('button-save-college');
    expect(api.callsTo('POST', '/university/colleges')[1].body).toEqual({ collegeCode: 'MED', nameEn: 'Faculty of Medicine', nameAr: 'كلية الطب', establishedYear: 2026, adminID: 205 });
    expect(id('dialog-college-form')).toBeNull();
    expect(text('text-college-count')).toBe('6 colleges');
    expect(text('text-admin-MED')).toBe('Hossam Galal');
    expect(text('text-admin-SCI')).toBe('Not assigned');
  });

  it('Edit college: locked Code, the Dean select from the instructors, the current dean and admin selected, the PUT body', () => {
    const { click, id, options, select, api, text } = render();
    click('button-edit-college-EDU');
    expect(id('input-college-code')).toBeNull();
    expect(text('text-college-code-locked')).toBe('EDU');
    expect(id<HTMLInputElement>('input-college-name-ar')!.value).toBe('كلية التربية');
    expect(options('select-college-dean')).toEqual([['', 'No dean'], ['2103', 'Amany Fouad'], ['2101', 'Hanan Abdelrahman'], ['2102', 'Walid Shawky']]);
    expect(id<HTMLSelectElement>('select-college-dean')!.value).toBe('');
    expect(id<HTMLSelectElement>('select-college-admin')!.value).toBe('203');
    select('select-college-dean', '2102');
    click('button-save-college');
    expect(api.callsTo('PUT', '/university/colleges/EDU')[0].body).toEqual({ nameEn: 'Faculty of Education', nameAr: 'كلية التربية', establishedYear: 1995, deanStaffID: 2102, adminID: 203 });
    expect(text('text-dean-EDU')).toBe('Walid Shawky');
  });

  it('Edit college: the Dean is selected by deanStaffID, not by the name', () => {
    const { click, id } = render({
      prepare: (api) => api.changes.push({ pattern: /^\/university\/colleges\/ALS$/, change: (body) => ({ ...body, deanName: 'Nermeen Hassan', deanStaffID: 2202 }) }),
    });
    click('button-edit-college-ALS');
    expect(id<HTMLSelectElement>('select-college-dean')!.value).toBe('2202');
  });

  it('Edit college: a dean sentence from the API shows under the Dean select', () => {
    const { click, text, select } = render({
      prepare: (api) => api.changes.push({ pattern: /^\/university\/colleges\/EDU\/instructors$/, change: (body) => [...(body as unknown as object[]), { staffID: 9999, nameEn: 'Not Here' }] }),
    });
    click('button-edit-college-EDU');
    select('select-college-dean', '9999');
    click('button-save-college');
    expect(text('error-deanStaffID')).toBe(DEAN_MESSAGE);
  });

  it('Deactivate and Activate ask first with the prototype texts, then post and reload', () => {
    const { click, text, api } = render();
    click('button-toggle-college-ALS');
    expect(text('dialog-confirm')).toContain('Deactivate Faculty of Al-Alsun (Languages)?');
    expect(text('dialog-confirm')).toContain('Students, instructors and the College Admin of this college will lose access to the portal until it is activated again. Records are kept.');
    click('button-confirm');
    expect(api.callsTo('POST', '/university/colleges/ALS/deactivate').length).toBe(1);
    click('button-toggle-college-ALS');
    expect(text('dialog-confirm')).toContain('Students, instructors and the College Admin will be able to sign in again.');
    click('button-confirm');
    expect(api.callsTo('POST', '/university/colleges/ALS/activate').length).toBe(1);
  });

  it('a failed toggle shows the API message in a Notice', () => {
    const { click, element } = render({ prepare: (api) => api.fail(/deactivate$/, { status: 409, code: 'conflict', message: 'Cannot deactivate now.' }) });
    click('button-toggle-college-ALS');
    click('button-confirm');
    expect(element.textContent).toContain('Cannot deactivate now.');
  });

  it('shows the error with Try again', () => {
    const page = render({ prepare: (api) => api.fail(/^\/university\/colleges$/) });
    expect(page.id('text-colleges-error')).not.toBeNull();
    page.api.clear();
    page.click('button-colleges-retry');
    expect(page.id('row-college-EDU')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    expect(render({ prepare: (api) => api.fail(/^\/university\/colleges$/, UNIVERSITY_FORBIDDEN) }).text('text-colleges-error')).toBe('University Admins only.');
  });
});
