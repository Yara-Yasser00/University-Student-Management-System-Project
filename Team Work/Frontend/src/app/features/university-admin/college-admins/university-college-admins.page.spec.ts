import { universityState } from '../../college-admin/testing/mock-university-data';
import { NATIONAL_ID_INVALID_MESSAGE, NATIONAL_ID_REQUIRED_MESSAGE } from '../../college-admin/testing/mock-college-admin.handlers';
import { ARABIC_NAME_MESSAGE, collegeHasAdminMessage } from '../../college-admin/testing/mock-university.handlers';
import { NAME_TITLE_MESSAGE } from '../../college-admin/college-format';
import { UNIVERSITY_FORBIDDEN, UniversityRenderOptions, renderUniversityPage } from '../university-admin.testing';
import { UniversityCollegeAdminsPage } from './university-college-admins.page';

const cells = (row: Element | null) => [...row!.querySelectorAll('td')].map((cell) => cell.textContent?.trim());

describe('UniversityCollegeAdminsPage', () => {
  const render = (options: UniversityRenderOptions = {}) => renderUniversityPage(UniversityCollegeAdminsPage, options);
  const lastQuery = (api: ReturnType<typeof render>['api']) => api.callsTo('GET', '/university/college-admins').at(-1)!.query;

  it('lists the admins (pageSize 200) with the API count and the Cairo last sign-in', () => {
    const { all, text, api, element } = render();
    expect(lastQuery(api)).toEqual({ pageSize: '200' });
    expect(text('text-admin-count')).toBe('5 admins');
    expect(all('th').map((th) => th.textContent)).toEqual(['College Admin', 'College', 'Email', 'Mobile', 'Last sign-in', 'Status', 'Actions']);
    expect(cells(element.querySelector('[data-testid="row-admin-ADM-EDU-004"]')).slice(0, 4)).toEqual(['Mohamed FathyADM-EDU-004', 'Faculty of Education', 'mohamed.fathy@hurghada.edu', '+20 100 417 2290']);
    expect(text('text-last-sign-in-ADM-EDU-004')).toBe('Today, 08:40');
    expect(text('text-last-sign-in-ADM-ALS-007')).toBe('Yesterday, 14:05');
    expect(text('text-last-sign-in-ADM-SCI-003')).toBe('08 Oct 2026');
  });

  it('"Never" when the admin never signed in', () => {
    const { text } = render({ prepare: () => (universityState.admins.find((item) => item.loginID === 'ADM-TH-002')!.lastSignInAt = null) });
    expect(text('text-last-sign-in-ADM-TH-002')).toBe('Never');
  });

  it('sends the search, college and status to the API; the filter options; the empty state', () => {
    const { type, select, api, options, element } = render();
    expect(options('select-admin-college-filter')[0]).toEqual(['', 'All colleges']);
    expect(options('select-admin-college-filter')).toContainEqual(['TH', 'Faculty of Tourism & Hotels']);
    expect(options('select-admin-status-filter')).toEqual([['', 'All statuses'], ['Active', 'Active'], ['Inactive', 'Inactive']]);
    type('input-admin-search', 'sara');
    select('select-admin-college-filter', 'FCAI');
    select('select-admin-status-filter', 'Inactive');
    expect(lastQuery(api)).toEqual({ search: 'sara', collegeCode: 'FCAI', status: 'Inactive', pageSize: '200' });
    expect(element.querySelector('app-empty-state')?.textContent).toContain('No admins match these filters');
  });

  it('View opens the admin record', () => {
    const { click, navigated } = render();
    click('button-view-admin-ADM-SCI-003');
    expect(navigated).toEqual(['/admin/system/college-admins/205']);
  });

  it('Add: the fields, the email hint, the college options and the note', () => {
    const { click, id, type, text, options } = render();
    click('button-add-admin');
    expect(id('input-admin-national-id')).not.toBeNull();
    expect(text('text-admin-email-hint')).toBe('—');
    type('input-admin-name-en', 'Dr. Nadia Kamal Fawzy');
    expect(text('text-admin-email-hint')).toBe('nadia.fawzy@hurghada.edu');
    const colleges = options('select-admin-college');
    expect(colleges.some((option) => option[1] === 'Not assigned')).toBe(false);
    expect(colleges).toContainEqual(['EDU', 'Faculty of Education · has Mohamed Fathy']);
    expect(colleges).toContainEqual(['TH', 'Faculty of Tourism & Hotels']);
    expect(text('dialog-admin-form')).toContain('The university email is created from the English name. The temporary password is shown once after saving.');
  });

  it('Add refuses a name that starts with a title: nothing is sent', () => {
    const { click, type, text, api } = render();
    click('button-add-admin');
    type('input-admin-name-en', 'Dr. Nadia Fawzy');
    click('button-save-admin');
    expect(text('error-nameEn')).toBe(NAME_TITLE_MESSAGE);
    expect(api.callsTo('POST', '/university/college-admins').length).toBe(0);
  });

  it('Add shows the API sentences under their fields (National ID included)', () => {
    const { click, type, text } = render();
    click('button-add-admin');
    type('input-admin-name-en', 'Nadia Fawzy');
    type('input-admin-mobile', '+20 100 000 1111');
    click('button-save-admin');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_REQUIRED_MESSAGE);
    expect(text('error-nameAr')).toBe(ARABIC_NAME_MESSAGE);
    type('input-admin-national-id', '123');
    click('button-save-admin');
    expect(text('error-nationalID')).toBe(NATIONAL_ID_INVALID_MESSAGE);
  });

  it('Add for a college that has an active admin: the 409 sentence under the College select, nothing saved', () => {
    const { click, type, select, text, api } = render();
    click('button-add-admin');
    type('input-admin-name-en', 'Nadia Fawzy');
    type('input-admin-name-ar', 'نادية فوزي');
    type('input-admin-national-id', '28501011234561');
    type('input-admin-mobile', '+20 100 000 1111');
    select('select-admin-college', 'EDU');
    click('button-save-admin');
    expect(text('error-collegeCode')).toBe(collegeHasAdminMessage('Faculty of Education', 'Mohamed Fathy'));
    expect(universityState.admins.length).toBe(5);
    expect(api.callsTo('POST', '/university/college-admins')[0].body).toEqual({ nameEn: 'Nadia Fawzy', nameAr: 'نادية فوزي', nationalID: '28501011234561', mobile: '+20 100 000 1111', collegeCode: 'EDU' });
  });

  it('Add for TH: Account created with the Login ID, the list reloads, the password is gone after Done', () => {
    const { click, type, select, text, id } = render();
    click('button-add-admin');
    type('input-admin-name-en', 'Nadia Fawzy');
    type('input-admin-name-ar', 'نادية فوزي');
    type('input-admin-national-id', '28501011234561');
    type('input-admin-mobile', '+20 100 000 1111');
    select('select-admin-college', 'TH');
    click('button-save-admin');
    expect(id('dialog-admin-form')).toBeNull();
    const dialog = text('dialog-account-created')!;
    expect(dialog).toContain('ADM-TH-003');
    expect(dialog).toContain('nadia.fawzy@hurghada.edu');
    expect(dialog).toContain('Give this password to the College Admin.');
    expect(text('text-admin-count')).toBe('6 admins');
    expect(id('row-admin-ADM-TH-003')).not.toBeNull();
    click('button-created-done');
    expect(id('dialog-account-created')).toBeNull();
  });

  it('Edit: National ID locked, the PUT body; a move to a college with an admin shows the 409 sentence', () => {
    const { click, id, select, api, text } = render();
    click('button-edit-admin-ADM-ALS-007');
    expect(id('input-admin-national-id')).toBeNull();
    expect(text('text-admin-national-id')).toContain('Cannot be changed');
    expect(text('text-admin-email-hint')).toBe('rania.samir@hurghada.edu');
    expect(id<HTMLSelectElement>('select-admin-college')!.value).toBe('ALS');
    select('select-admin-college', 'SCI');
    click('button-save-admin');
    expect(api.callsTo('PUT', '/university/college-admins/204')[0].body).toEqual({ nameEn: 'Rania Samir', nameAr: 'رانيا سمير', mobile: '+20 101 655 3108', collegeCode: 'SCI' });
    expect(text('error-collegeCode')).toBe(collegeHasAdminMessage('Faculty of Science', 'Hossam Galal'));
    select('select-admin-college', 'TH');
    click('button-save-admin');
    expect(id('dialog-admin-form')).toBeNull();
    expect(text('row-admin-ADM-ALS-007')).toContain('Faculty of Tourism & Hotels');
  });

  it('Deactivate asks first with the prototype text, then posts and reloads', () => {
    const { click, text, api } = render();
    click('button-toggle-admin-ADM-EDU-004');
    expect(text('dialog-confirm')).toContain('Deactivate Mohamed Fathy?');
    expect(text('dialog-confirm')).toContain('Mohamed Fathy will no longer be able to sign in. Faculty of Education will have no active College Admin.');
    click('button-confirm');
    expect(api.callsTo('POST', '/university/college-admins/203/deactivate').length).toBe(1);
    expect(text('row-admin-ADM-EDU-004')).toContain('Inactive');
  });

  it('Activate when the college already has an active admin shows the API message in a Notice', () => {
    const { click, text, element } = render({ prepare: () => (universityState.admins.find((item) => item.loginID === 'ADM-TH-002')!.collegeCode = 'EDU') });
    click('button-toggle-admin-ADM-TH-002');
    expect(text('dialog-confirm')).toContain('Yasser Amin will be able to sign in again.');
    click('button-confirm');
    expect(element.textContent).toContain('already has an active College Admin (Mohamed Fathy)');
    expect(text('row-admin-ADM-TH-002')).toContain('Inactive');
  });

  it('shows the error with Try again', () => {
    const page = render({ prepare: (api) => api.fail(/^\/university\/college-admins$/) });
    expect(page.id('text-admins-error')).not.toBeNull();
    page.api.clear();
    page.click('button-admins-retry');
    expect(page.id('row-admin-ADM-EDU-004')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    expect(render({ prepare: (api) => api.fail(/^\/university\/college-admins$/, UNIVERSITY_FORBIDDEN) }).text('text-admins-error')).toBe('University Admins only.');
  });
});
