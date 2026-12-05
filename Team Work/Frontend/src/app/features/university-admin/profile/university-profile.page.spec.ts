import { renderUniversityPage } from '../university-admin.testing';
import { UniversityProfilePage } from './university-profile.page';

describe('UniversityProfilePage', () => {
  const render = () => {
    const page = renderUniversityPage(UniversityProfilePage);
    const rows = (testId: string) => [...page.id(testId)!.querySelectorAll('.detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    return { ...page, rows };
  };

  it('shows Hany Abbas with Scope, Position, Appointed and Status, and no Office', () => {
    const { element, rows } = render();
    expect(element.querySelector('.profile-summary h2')?.textContent).toBe('Hany Abbas');
    expect(rows('section-personal')[2]).toEqual(['Admin ID', 'ADM-UNI-001']);
    expect(rows('section-personal')[5]).toEqual(['National ID', '•••••••••0219']);
    expect(rows('section-administrative')).toEqual([['Scope', 'All colleges'], ['Position', 'University System Administrator'], ['Appointed', '01 July 2021'], ['Status', 'Active']]);
    expect(element.textContent).not.toContain('Office');
  });

  it('saves the three contact fields', () => {
    const { type, click, api, id } = render();
    expect(id<HTMLInputElement>('input-admin-mobile')!.value).toBe('+20 100 555 1840');
    type('input-admin-mobile', '+20 100 000 0001');
    click('button-save-profile');
    expect(api.callsTo('PUT', '/me/contact')[0].body).toEqual({ mobile: '+20 100 000 0001', emergencyName: 'Laila Abbas', emergencyPhone: '+20 122 640 1187' });
  });
});
