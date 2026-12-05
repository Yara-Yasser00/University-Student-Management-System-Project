import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { InstructorContactUpdate, PermissionKey } from '../../../models';
import { InstructorService } from '../instructor.service';
import { profileSample } from '../instructor.testing';
import { INSTRUCTOR_PROFILE_LOAD_ERROR, InstructorProfilePage, MOBILE_REQUIRED, contactBody } from './instructor-profile.page';

describe('InstructorProfilePage', () => {
  let saved: InstructorContactUpdate[];
  let saveAnswer: () => Observable<void>;

  function render(options: { canEdit?: boolean; loadFails?: boolean } = {}) {
    saved = [];
    saveAnswer = () => of(undefined);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: InstructorService,
          useValue: {
            profile: () => (options.loadFails ? throwError(() => ({ status: 500, code: 'server_error', message: 'x' })) : of(profileSample())),
            saveContact: (body: InstructorContactUpdate) => {
              saved.push(body);
              return saveAnswer();
            },
          },
        },
        { provide: PermissionsService, useValue: { can: (key: PermissionKey) => key !== 'instructor.editContact' || options.canEdit !== false } },
      ],
    });
    const fixture = TestBed.createComponent(InstructorProfilePage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const id = <T extends Element = HTMLElement>(testId: string) => q<T>(`[data-testid="${testId}"]`);
    const type = (testId: string, value: string) => {
      const input = id<HTMLInputElement>(testId)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const save = () => {
      id<HTMLButtonElement>('button-save-profile')!.click();
      fixture.detectChanges();
    };
    const section = (title: string) => [...element.querySelectorAll('.student-profile-card')].find((card) => card.querySelector('h2')?.textContent === title)!;
    const rows = (title: string) => [...section(title).querySelectorAll('.detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    return { fixture, element, q, id, type, save, section, rows };
  }

  it('shows the heading and the side card (D66 initials)', () => {
    const { q, id } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('Faculty record');
    expect(q('.page-header h1')?.textContent).toBe('My Profile');
    expect(id('button-save-profile')?.textContent?.trim()).toBe('Save contact details');
    expect(q('.profile-avatar')?.textContent).toBe('AN');
    expect(q('.profile-summary h2')?.textContent).toBe('Dr. Amr Nassar');
    expect(q('.profile-summary > p')?.textContent).toBe('INS-0048');
    expect(q('.profile-summary .status-pill')?.textContent).toBe('Active account');
    expect(q('.controlled-note span')?.textContent).toBe('Associate Professor · Information Systems');
    expect((q('.profile-cover') as HTMLElement).style.backgroundImage).toContain('/img/fcai.jpg');
  });

  it('D30: no demo banner (the dev mock is deleted)', () => {
    expect(render().id('banner-demo-profile')).toBeNull();
  });

  it('shows the three sections with their tags and values', () => {
    const { rows, section } = render();
    expect(rows('Personal Information')).toEqual([
      ['Arabic Name', 'د. عمرو نصار'], ['English Name', 'Dr. Amr Nassar'], ['Instructor ID', 'INS-0048'],
      ['Gender', 'Male'], ['Nationality', 'Egyptian'], ['Date of Birth', '03 March 1979'], ['National ID', '•••••••••••••'],
    ]);
    expect(rows('Academic Information')).toEqual([
      ['College', 'Faculty of Computers & Artificial Intelligence'], ['Department', 'Information Systems'], ['Academic Rank', 'Associate Professor'],
      ['Specialization', 'Database Systems & Data Engineering'], ['Advising', '17 students · all levels'], ['Status', 'Active'],
    ]);
    expect(section('Personal Information').querySelector('.eyebrow')?.textContent).toBe('Identity');
    expect(section('Contact Information').querySelector('.editable-tag')?.textContent?.trim()).toBe('Editable');
    expect(section('Academic Information').querySelector('.eyebrow')?.textContent).toBe('Appointment');
    expect(section('Academic Information').querySelector('.controlled-tag')?.textContent?.trim()).toBe('Read only');
  });

  it('shows the email read only and the four inputs with their lengths', () => {
    const { id, rows } = render();
    expect(rows('Contact Information')).toEqual([['University Email', 'amr.nassar@hurghada.edu']]);
    expect(['mobile', 'office', 'emergency-contact', 'emergency-phone'].map((key) => [id<HTMLInputElement>(`input-instructor-${key}`)!.value, id(`input-instructor-${key}`)!.getAttribute('maxlength')])).toEqual([
      ['+20 100 338 4472', '20'], ['Faculty Building B · Room 214', '50'], ['Heba Nassar', '150'], ['+20 111 482 9930', '20'],
    ]);
  });

  it('Mobile is required: nothing is sent', () => {
    const { type, save, id } = render();
    type('input-instructor-mobile', '   ');
    save();
    expect(saved).toEqual([]);
    expect(id('error-input-instructor-mobile')?.textContent).toBe(MOBILE_REQUIRED);
  });

  it('sends blank optional fields as null; 204 shows "Saved" and updates the side card', () => {
    const { type, save, id, q } = render();
    type('input-instructor-mobile', ' +20 100 000 0000 ');
    type('input-instructor-office', '  ');
    save();
    expect(saved).toEqual([{ mobile: '+20 100 000 0000', office: null, emergencyName: 'Heba Nassar', emergencyPhone: '+20 111 482 9930' }]);
    expect(id('button-save-profile')?.textContent?.trim()).toBe('Saved');
    expect(q('.profile-contact')?.textContent).toContain('+20 100 000 0000');
  });

  it('400 validation_error shows the field errors under the fields', () => {
    const { save, id } = render();
    saveAnswer = () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Check', fieldErrors: { office: 'Office must be 50 characters or fewer.' } }));
    save();
    expect(id('error-input-instructor-office')?.textContent).toBe('Office must be 50 characters or fewer.');
    expect(id('button-save-profile')?.textContent?.trim()).toBe('Save contact details');
  });

  it('builds the body from the form', () => {
    expect(contactBody({ mobile: ' 1 ', office: '', emergencyName: ' A ', emergencyPhone: ' ' })).toEqual({ mobile: '1', office: null, emergencyName: 'A', emergencyPhone: null });
  });

  it('D33, D69: with editContact off, read-only contact text and the locked tag', () => {
    const { id, rows, section } = render({ canEdit: false });
    expect(id('button-save-profile')).toBeNull();
    expect(id('tag-contact-locked')?.textContent?.trim()).toBe('Contact editing disabled by the University Admin');
    expect(id('input-instructor-mobile')).toBeNull();
    expect(rows('Contact Information')).toEqual([
      ['University Email', 'amr.nassar@hurghada.edu'], ['Mobile', '+20 100 338 4472'], ['Office', 'Faculty Building B · Room 214'],
      ['Emergency Contact', 'Heba Nassar'], ['Emergency Phone', '+20 111 482 9930'],
    ]);
    expect(section('Contact Information').querySelector('.controlled-tag')?.textContent?.trim()).toBe('Read only');
  });

  it('shows the load error with Try again', () => {
    const { id } = render({ loadFails: true });
    expect(id('text-instructor-profile-error')?.textContent).toBe(INSTRUCTOR_PROFILE_LOAD_ERROR);
    expect(id('button-instructor-profile-retry')).not.toBeNull();
  });
});
