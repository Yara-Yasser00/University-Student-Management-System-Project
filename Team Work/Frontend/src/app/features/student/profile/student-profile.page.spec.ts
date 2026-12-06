import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { ApiError, StudentContactUpdate, StudentProfile } from '../../../models';
import { StudentService } from '../student.service';
import { CITY_REQUIRED, MOBILE_REQUIRED, PROFILE_SAVE_ERROR, SAVED_LABEL_MS, StudentProfilePage } from './student-profile.page';
import { CITY_INVALID, MOBILE_INVALID, PHONE_INVALID } from '../../../shared/format/contact-rules';

function sample(): StudentProfile {
  return {
    role: 'Student',
    loginID: 'ST-2021-0842',
    nameEn: 'Mariam Khaled Hassan',
    nameAr: 'مريم خالد حسن',
    email: 'mariam.hassan@hurghada.edu',
    gender: 'Female',
    nationality: 'Egyptian',
    dateOfBirth: '2004-05-18',
    placeOfBirth: 'Alexandria, Egypt',
    nationalIDMasked: '•••••••••••••',
    guardianName: 'Khaled Hassan',
    guardianOccupation: 'Civil Engineer',
    guardianMobile: '01022217803',
    city: 'Alexandria',
    address: '14 El-Horreya Avenue',
    mobile: '01064429081',
    homePhone: '+20 3 555 0148',
    emergencyName: 'Khaled Hassan',
    emergencyPhone: '01022217803',
    certificateType: 'General Secondary – Mathematics',
    schoolName: 'Al Safwa Language School',
    graduationYear: 2021,
    previousScore: 95.6,
    collegeCode: 'FCAI',
    collegeNameEn: 'Faculty of Computers & Artificial Intelligence',
    departmentName: 'Information Systems',
    level: 'Junior',
    academicStatus: 'Continuing',
    advisorName: 'Dr. Amr Nassar',
  };
}

describe('StudentProfilePage', () => {
  let saveResult: () => Observable<void>;
  let sent: StudentContactUpdate[];

  function render(options: { profile?: StudentProfile; canEdit?: boolean } = {}) {
    sent = [];
    saveResult = () => of(undefined);
    TestBed.configureTestingModule({
      providers: [
        { provide: PermissionsService, useValue: { can: (key: string) => (key === 'student.editContact' ? (options.canEdit ?? true) : true) } },
        {
          provide: StudentService,
          useValue: {
            profile: () => of(options.profile ?? sample()),
            saveContact: (body: StudentContactUpdate) => {
              sent.push(body);
              return saveResult();
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(StudentProfilePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends HTMLElement = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    const sections = () =>
      Array.from(element.querySelectorAll('.student-profile-card')).map((section) => ({
        title: section.querySelector('h2')?.textContent,
        eyebrow: section.querySelector('.eyebrow')?.textContent,
        tag: section.querySelector('.section-heading > span')?.textContent?.trim(),
        rows: Array.from(section.querySelectorAll('.student-readonly-value')).map((row) => [row.querySelector('span')?.textContent, row.querySelector('strong')?.textContent]),
        inputs: Array.from(section.querySelectorAll('input')).map((input) => input.getAttribute('data-testid')),
      }));
    const type = (testId: string, value: string) => {
      const input = q<HTMLInputElement>(`[data-testid="${testId}"]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const save = () => {
      q<HTMLButtonElement>('[data-testid="button-save-profile"]')!.click();
      fixture.detectChanges();
    };
    return { fixture, element, q, text, sections, type, save };
  }

  afterEach(() => vi.useRealTimers());

  it('shows the heading, the side card and the five sections in order', () => {
    const { text, q, sections } = render();
    expect(text('.page-header h1')).toBe('My Profile');
    expect(text('.page-header .eyebrow')).toBe('Student record');
    expect(text('.profile-avatar')).toBe('MH');
    expect(text('.profile-summary h2')).toBe('Mariam Khaled Hassan');
    expect(text('.profile-summary .status-pill')).toBe('Continuing');
    expect(text('.profile-summary .controlled-note')).toBe('Junior · Information Systems');
    expect((q('.profile-cover') as HTMLElement).style.backgroundImage).toContain('/img/fcai.jpg');

    const all = sections();
    expect(all.map((section) => [section.eyebrow, section.title, section.tag])).toEqual([
      ['Identity', 'Personal Information', 'Read only'],
      ['Family', 'Family Information', 'Read only'],
      ['Contact', 'Contact Information', 'Editable'],
      ['Admission', 'Previous Qualification', 'Read only'],
      ['Academic standing', 'Academic Record', 'Read only'],
    ]);
    expect(all[0].rows).toEqual([
      ['Arabic Name', 'مريم خالد حسن'],
      ['English Name', 'Mariam Khaled Hassan'],
      ['University ID', 'ST-2021-0842'],
      ['Gender', 'Female'],
      ['Nationality', 'Egyptian'],
      ['Date of Birth', '18 May 2004'],
      ['Place of Birth', 'Alexandria, Egypt'],
      ['National ID / Passport No.', '•••••••••••••'],
    ]);
    expect(all[1].rows).toEqual([
      ['Guardian Name', 'Khaled Hassan'],
      ['Guardian Occupation', 'Civil Engineer'],
      ['City', 'Alexandria'],
      ['Address', '14 El-Horreya Avenue'],
      ['Home Phone', '+20 3 555 0148'],
      ['Mobile', '01022217803'],
    ]);
    expect(all[2].rows).toEqual([['University Email', 'mariam.hassan@hurghada.edu']]);
    expect(all[2].inputs).toEqual([
      'input-profile-address',
      'input-profile-city',
      'input-profile-mobile',
      'input-profile-home-phone',
      'input-profile-emergency-contact',
      'input-profile-emergency-phone',
    ]);
    expect(all[3].rows).toEqual([
      ['Qualification', 'General Secondary – Mathematics'],
      ['Graduation Year', '2021'],
      ['School', 'Al Safwa Language School'],
      ['Percentage', '95.6%'],
    ]);
    expect(all[4].rows).toEqual([
      ['College', 'Faculty of Computers & Artificial Intelligence'],
      ['Department', 'Information Systems'],
      ['Level', 'Junior'],
      ['Status', 'Continuing'],
      ['Academic Advisor', 'Dr. Amr Nassar'],
    ]);
  });

  it('does not show the fields that have no column', () => {
    const { element } = render();
    for (const label of ['Qualification Session', 'Total Marks', 'Expected graduation', 'P.O. Box']) expect(element.textContent).not.toContain(label);
  });

  it('shows — for null values, General Division and "Not assigned"', () => {
    const profile = { ...sample(), placeOfBirth: null, guardianOccupation: null, homePhone: null, departmentName: null, level: 'Sophomore' as const, advisorName: null };
    const { sections, text } = render({ profile });
    const all = sections();
    expect(all[0].rows).toContainEqual(['Place of Birth', '—']);
    expect(all[1].rows).toContainEqual(['Guardian Occupation', '—']);
    expect(all[1].rows).toContainEqual(['Home Phone', '—']);
    expect(all[4].rows).toContainEqual(['Department', 'General Division']);
    expect(all[4].rows).toContainEqual(['Academic Advisor', 'Not assigned']);
    expect(text('.profile-summary .controlled-note')).toBe('Sophomore · General Division');
  });

  it('shows no demo banner (D30, the dev mock is deleted)', () => {
    expect(render().q('.demo-banner')).toBeNull();
  });

  it('limits the contact inputs to the API column lengths', () => {
    const { element } = render();
    const limits = Object.fromEntries(Array.from(element.querySelectorAll('[data-testid="section-contact"] input')).map((input) => [input.getAttribute('data-testid'), input.getAttribute('maxlength')]));
    expect(limits).toEqual({
      'input-profile-address': '250',
      'input-profile-city': '50',
      'input-profile-mobile': '20',
      'input-profile-home-phone': '20',
      'input-profile-emergency-contact': '150',
      'input-profile-emergency-phone': '20',
    });
  });

  it('the side card follows the Mobile field while typing', () => {
    const { type, text } = render();
    type('input-profile-mobile', '01000000000');
    expect(text('.profile-contact')).toContain('01000000000');
  });

  it('saves the contact details, shows "Saved" and updates the Family copies', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { type, save, text, sections, fixture } = render();
    type('input-profile-city', ' Hurghada ');
    type('input-profile-home-phone', '');
    save();
    expect(sent).toEqual([{ mobile: '01064429081', address: '14 El-Horreya Avenue', city: 'Hurghada', homePhone: null, emergencyName: 'Khaled Hassan', emergencyPhone: '01022217803' }]);
    expect(text('[data-testid="button-save-profile"]')).toBe('Saved');
    expect(sections()[1].rows).toContainEqual(['City', 'Hurghada']);
    expect(sections()[1].rows).toContainEqual(['Home Phone', '—']);
    vi.advanceTimersByTime(SAVED_LABEL_MS);
    fixture.detectChanges();
    expect(text('[data-testid="button-save-profile"]')).toBe('Save contact details');
  });

  it('disables the button while the request runs', () => {
    const { save, q, fixture } = render();
    const pending = new Subject<void>();
    saveResult = () => pending;
    save();
    expect(q<HTMLButtonElement>('[data-testid="button-save-profile"]')!.disabled).toBe(true);
    pending.next();
    pending.complete();
    fixture.detectChanges();
    expect(q<HTMLButtonElement>('[data-testid="button-save-profile"]')!.disabled).toBe(false);
  });

  it('checks Mobile and City before sending', () => {
    const { type, save, text, q } = render();
    type('input-profile-mobile', '  ');
    type('input-profile-city', '');
    save();
    expect(sent).toEqual([]);
    expect(text('[data-testid="error-input-profile-mobile"]')).toBe(MOBILE_REQUIRED);
    expect(text('[data-testid="error-input-profile-city"]')).toBe(CITY_REQUIRED);
    expect(q('[data-testid="error-input-profile-mobile"]')?.classList.contains('field-error')).toBe(true);
    expect(q<HTMLInputElement>('[data-testid="input-profile-mobile"]')!.value).toBe('  ');
  });

  it('shows the API field errors under their fields and keeps the edits', () => {
    const { type, save, text, q } = render();
    const error: ApiError = { status: 400, code: 'validation_error', message: 'Check the fields.', fieldErrors: { emergencyPhone: 'Enter a valid phone number.' } };
    saveResult = () => throwError(() => error);
    type('input-profile-emergency-phone', '01012345678');
    save();
    expect(text('[data-testid="error-input-profile-emergency-phone"]')).toBe('Enter a valid phone number.');
    expect(q<HTMLInputElement>('[data-testid="input-profile-emergency-phone"]')!.value).toBe('01012345678');
    expect(text('[data-testid="button-save-profile"]')).toBe('Save contact details');
  });

  it('F10.2 B: wrong mobile, home phone, city and emergency phone show their sentences and nothing is sent', () => {
    const { type, save, text } = render();
    type('input-profile-mobile', '+20 100 123 4567');
    type('input-profile-home-phone', '03 abc');
    type('input-profile-city', 'Alexandria 2');
    type('input-profile-emergency-phone', '0102');
    save();
    expect(text('[data-testid="error-input-profile-mobile"]')).toBe(MOBILE_INVALID);
    expect(text('[data-testid="error-input-profile-home-phone"]')).toBe(PHONE_INVALID);
    expect(text('[data-testid="error-input-profile-city"]')).toBe(CITY_INVALID);
    expect(text('[data-testid="error-input-profile-emergency-phone"]')).toBe(MOBILE_INVALID);
    expect(sent).toEqual([]);
  });

  it('F10.2 update: an old saved mobile with +20 is checked on every save, like the API; an empty emergency phone is fine', () => {
    const { type, save, text } = render({ profile: { ...sample(), mobile: '+20 106 442 9081', emergencyPhone: null } });
    type('input-profile-address', '15 El-Horreya Avenue');
    save();
    expect(text('[data-testid="error-input-profile-mobile"]')).toBe(MOBILE_INVALID);
    expect(text('[data-testid="error-input-profile-emergency-phone"]')).toBeNull();
    expect(sent).toEqual([]);
    type('input-profile-mobile', '01064429081');
    save();
    expect(sent.length).toBe(1);
  });

  it('F10.2 B: a 400 fieldErrors.mobile (duplicate) shows under the Mobile input', () => {
    const { type, save, text } = render();
    saveResult = () => throwError(() => ({ status: 400, code: 'validation_error', message: 'x', fieldErrors: { mobile: 'This mobile number is already used.' } }));
    type('input-profile-mobile', '01012345678');
    save();
    expect(text('[data-testid="error-input-profile-mobile"]')).toBe('This mobile number is already used.');
  });

  it('shows the general save error for any other failure', () => {
    const { save, text } = render();
    saveResult = () => throwError(() => ({ status: 0, code: 'network_error', message: 'x' }));
    save();
    expect(text('[data-testid="text-profile-save-error"]')).toBe(PROFILE_SAVE_ERROR);
  });

  it('a 403 permission_disabled shows the Edit contact details sentence (Yara, 4 Dec 2026)', () => {
    const { save, text } = render();
    saveResult = () => throwError(() => ({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' }));
    save();
    expect(text('[data-testid="text-profile-save-error"]')).toBe('Editing contact details is turned off by the University Admin.');
  });

  it('is read only when student.editContact is off (D33)', () => {
    const { element, q, text, sections } = render({ canEdit: false });
    expect(element.querySelectorAll('input').length).toBe(0);
    expect(q('[data-testid="button-save-profile"]')).toBeNull();
    expect(text('[data-testid="tag-contact-locked"]')).toBe('Contact editing disabled by the University Admin');
    expect(q('[data-testid="tag-contact-locked"]')?.className).toBe('controlled-tag no-print');
    expect(q('[data-testid="tag-contact-locked"] svg')).not.toBeNull();
    const contact = sections()[2];
    expect(contact.tag).toBe('Read only');
    expect(contact.rows).toEqual([
      ['Address', '14 El-Horreya Avenue'],
      ['City', 'Alexandria'],
      ['Mobile', '01064429081'],
      ['Home Phone', '+20 3 555 0148'],
      ['University Email', 'mariam.hassan@hurghada.edu'],
      ['Emergency Contact', 'Khaled Hassan'],
      ['Emergency Phone', '01022217803'],
    ]);
  });
});
