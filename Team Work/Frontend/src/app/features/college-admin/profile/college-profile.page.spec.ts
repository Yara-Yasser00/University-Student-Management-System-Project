import { FORBIDDEN, renderCollegePage } from '../college-admin.testing';
import { COLLEGE_PROFILE_LOAD_ERROR, COLLEGE_PROFILE_SAVE_ERROR, CollegeProfilePage, MOBILE_REQUIRED, adminContactBody } from './college-profile.page';

describe('CollegeProfilePage', () => {
  const render = (options: Parameters<typeof renderCollegePage>[1] = {}) => {
    const page = renderCollegePage(CollegeProfilePage, options);
    const rows = (testId: string) => [...page.id(testId)!.querySelectorAll('.detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    return { ...page, rows };
  };

  it('shows the heading, the side card and the three sections', () => {
    const { element, rows, text } = render();
    expect(element.querySelector('.page-header h1')?.textContent).toBe('My Profile');
    expect(element.querySelector('.profile-summary h2')?.textContent).toBe('Sara Adel');
    expect(element.querySelector('.profile-avatar')?.textContent).toBe('SA');
    expect(text('button-save-profile')).toBe('Save contact details');
    expect(rows('section-personal')).toEqual([
      ['Arabic Name', 'سارة عادل'], ['English Name', 'Sara Adel'], ['Admin ID', 'ADM-FCAI-012'], ['Gender', 'Female'], ['Nationality', 'Egyptian'], ['National ID', '•••••••••0318'],
    ]);
    expect(rows('section-administrative')).toEqual([
      ['College', 'Faculty of Computers & Artificial Intelligence'], ['Position', 'College Administrator'], ['Appointed', '01 September 2023'], ['Status', 'Active'],
    ]);
    expect(rows('section-contact')).toEqual([['University Email', 'sara.adel@hurghada.edu']]);
  });

  it('shows "—" for an admin with no nationality or appointment date', () => {
    const { rows } = render({ loginID: 'ADM-FCAI-013' });
    expect(rows('section-personal')[4]).toEqual(['Nationality', '—']);
    expect(rows('section-administrative')[2]).toEqual(['Appointed', '—']);
  });

  it('has the three contact inputs with their lengths, always editable', () => {
    const { id } = render();
    expect(['mobile', 'emergency-contact', 'emergency-phone'].map((key) => [id<HTMLInputElement>(`input-admin-${key}`)!.value, id(`input-admin-${key}`)!.getAttribute('maxlength'), id<HTMLInputElement>(`input-admin-${key}`)!.disabled])).toEqual([
      ['01028846031', '20', false], ['Mohamed Adel', '150', false], ['01009124410', '20', false],
    ]);
  });

  it('Mobile is required: nothing is sent', () => {
    const { type, click, text, api } = render();
    type('input-admin-mobile', '  ');
    click('button-save-profile');
    expect(api.callsTo('PUT', '/me/contact')).toEqual([]);
    expect(text('error-input-admin-mobile')).toBe(MOBILE_REQUIRED);
  });

  it('saves the contact: blank optional fields as null, "Saved" and the side card updates', () => {
    const { type, click, text, api, element } = render();
    type('input-admin-mobile', ' 01000000000 ');
    type('input-admin-emergency-contact', ' ');
    click('button-save-profile');
    expect(api.callsTo('PUT', '/me/contact').map((call) => call.body)).toEqual([{ mobile: '01000000000', emergencyName: null, emergencyPhone: '01009124410' }]);
    expect(text('button-save-profile')).toBe('Saved');
    expect(element.querySelector('.profile-summary')?.textContent).toContain('01000000000');
    expect(adminContactBody({ mobile: 'a', emergencyName: '', emergencyPhone: '' })).toEqual({ mobile: 'a', emergencyName: null, emergencyPhone: null });
  });

  it('400 shows the API field errors; another failure shows the save error', () => {
    const { type, click, text, api } = render();
    api.fail(/^\/me\/contact$/, { status: 400, code: 'validation_error', message: 'Check the fields.', fieldErrors: { emergencyPhone: 'Emergency Phone must be 20 characters or fewer.' } });
    type('input-admin-emergency-phone', '01012345678');
    click('button-save-profile');
    expect(text('error-input-admin-emergency-phone')).toBe('Emergency Phone must be 20 characters or fewer.');
    api.clear();
    api.fail(/^\/me\/contact$/);
    type('input-admin-emergency-phone', '01012345679');
    click('button-save-profile');
    expect(text('text-college-profile-save-error')).toBe(COLLEGE_PROFILE_SAVE_ERROR);
  });

  it('is busy while loading', () => {
    const { element } = render({ prepare: (api) => api.pending.push(/^\/me\/profile$/) });
    expect(element.querySelector('.portal-content')?.getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector('[data-testid="section-contact"]')).toBeNull();
  });

  it('shows the error and loads again on "Try again"; 403 shows the API message', () => {
    const { text, click, api, id } = render({ prepare: (api) => api.fail(/^\/me\/profile$/) });
    expect(text('text-college-profile-error')).toBe(COLLEGE_PROFILE_LOAD_ERROR);
    api.clear();
    click('button-college-profile-retry');
    expect(id('section-contact')).not.toBeNull();
  });

  it('403 shows the API message', () => {
    const { text } = render({ prepare: (api) => api.fail(/^\/me\/profile$/, FORBIDDEN) });
    expect(text('text-college-profile-error')).toBe('College Admins only.');
  });
});
