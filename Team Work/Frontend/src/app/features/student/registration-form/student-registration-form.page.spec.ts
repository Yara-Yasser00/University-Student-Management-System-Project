import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { CLOCK } from '../../../core/clock';
import { TermService } from '../../../core/term/term.service';
import { PermissionKey, RegistrationForm } from '../../../models';
import { StudentRegistrationService } from '../registration/student-registration.service';
import {
  DECISION_APPROVED_TEXT,
  DECISION_CHANGES_TEXT,
  FORM_DESCRIPTION,
  REGISTRATION_FORM_LOAD_ERROR,
  StudentRegistrationFormPage,
  formDate,
} from './student-registration-form.page';

function juniorForm(): RegistrationForm {
  return {
    student: { studentID: 1, loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', level: 'Junior', collegeNameEn: 'Faculty of Computers & Artificial Intelligence', departmentName: 'Information Systems', headOfDepartmentName: 'Dr. Amr Nassar' },
    advisor: { name: 'Dr. Amr Nassar', email: 'amr.nassar@hurghada.edu' },
    cumulativeGPA: 3.47,
    allowedHours: 21,
    registeredHours: 9,
    courses: [
      { courseCode: 'IS 301', courseName: 'Database Systems', creditHours: 3, lecture: { day: 'Sun', startTime: '09:00:00', endTime: '12:00:00' }, group: { groupNumber: 2, groupType: 'Section', day: 'Thu', startTime: '13:00:00', endTime: '15:00:00' } },
      { courseCode: 'CS 315', courseName: 'Operating Systems', creditHours: 3, lecture: { day: 'Mon', startTime: '09:00:00', endTime: '12:00:00' }, group: { groupNumber: 1, groupType: 'Lab', day: 'Tue', startTime: '13:00:00', endTime: '15:00:00' } },
      { courseCode: 'STA 201', courseName: 'Applied Statistics', creditHours: 3, lecture: { day: 'Tue', startTime: '12:00:00', endTime: '15:00:00' }, group: null },
    ],
    decision: 'AwaitingSignature',
    advisorNote: null,
    savedAt: '2026-10-12T09:14:00Z',
    decidedAt: null,
  };
}

function generalDivisionForm(): RegistrationForm {
  return {
    ...juniorForm(),
    student: { studentID: 7, loginID: 'ST-2026-0113', nameEn: 'Hassan Tarek Amin', level: 'Freshman', collegeNameEn: 'Faculty of Computers & Artificial Intelligence', departmentName: null, headOfDepartmentName: null },
    advisor: null,
    cumulativeGPA: null,
    allowedHours: 18,
    decision: null,
    savedAt: null,
  };
}

describe('StudentRegistrationFormPage', () => {
  function render(form: RegistrationForm | 'error' = juniorForm(), options: { print?: boolean; college?: string | null } = {}) {
    TestBed.configureTestingModule({
      providers: [
        { provide: StudentRegistrationService, useValue: { getRegistrationForm: () => (form === 'error' ? throwError(() => ({ status: 500 })) : of(form)) } },
        { provide: TermService, useValue: { current: () => of({ termID: 1, academicYear: '2026/2027', termName: 'First' }) } },
        { provide: PermissionsService, useValue: { can: (key: PermissionKey) => key !== 'student.printRegistration' || options.print !== false } },
        { provide: AuthService, useValue: { currentUser: () => ({ collegeCode: options.college === undefined ? 'FCAI' : options.college }) } },
        { provide: CLOCK, useValue: () => new Date(2026, 9, 15, 10, 0) },
      ],
    });
    const fixture = TestBed.createComponent(StudentRegistrationFormPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const id = <T extends Element = HTMLElement>(testId: string) => q<T>(`[data-testid="${testId}"]`);
    const text = (testId: string) => id(testId)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    const info = () => [...element.querySelectorAll('.form-info-grid .detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    return { fixture, element, q, id, text, info };
  }

  it('shows the heading with the term and the description', () => {
    const { q } = render();
    expect(q('.page-header .eyebrow')?.textContent).toBe('Print form · 2026/2027 · First Term');
    expect(q('.page-header h1')?.textContent).toBe('Student Registration Form');
    expect(q('.page-description')?.textContent).toBe(FORM_DESCRIPTION);
    expect(q('.page-header')?.classList).toContain('no-print');
  });

  it('D38: the description has no sample text and the sample note is absent', () => {
    const { q, id } = render(juniorForm());
    expect(q('.page-description')?.textContent).toBe(FORM_DESCRIPTION);
    expect(id('text-sample-form-note')).toBeNull();
  });

  it('shows the letterhead with the HU and college seals and the academic year', () => {
    const { element, q } = render();
    const logos = [...element.querySelectorAll('.document-logo')].map((img) => img.getAttribute('src'));
    expect(logos).toEqual(['/img/logo-hu.png', '/img/logo-fcai.png']);
    expect(q('.document-title-block')?.textContent).toBe('HURGHADA UNIVERSITYStudent Registration FormAcademic Year 2026/2027 · First Term');
  });

  it('uses the signed-in user college seal', () => {
    const { element } = render(juniorForm(), { college: 'SCI' });
    expect(element.querySelectorAll('.document-logo')[1].getAttribute('src')).toBe('/img/logo-sci.png');
  });

  it('student with a department: info grid, courses, totals and three signatures', () => {
    const { info, element, text, id } = render();
    expect(info()).toEqual([
      ['Student Name', 'Mariam Khaled Hassan'],
      ['Student ID', 'ST-2021-0842'],
      ['Level', 'Junior'],
      ['Department', 'Information Systems'],
      ['Academic Advisor', 'Dr. Amr Nassar'],
      ['Advisor Email', 'amr.nassar@hurghada.edu'],
      ['Cumulative GPA', '3.47'],
      ['Allowed Credit Hours', '21'],
    ]);
    const rows = [...element.querySelectorAll('.student-registration-form-table tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent));
    expect(rows).toEqual([
      ['IS 301', 'Database Systems', 'Section 2', '3', '3', '2', '—'],
      ['CS 315', 'Operating Systems', 'Lab 1', '3', '3', '—', '2'],
      ['STA 201', 'Applied Statistics', '—', '3', '3', '—', '—'],
    ]);
    expect(text('text-registered-hours')).toBe('9');
    expect(text('text-registration-date')).toBe(formDate(new Date('2026-10-12T09:14:00Z')));
    const signatures = id('registration-form-signatures')!;
    expect(signatures.classList).not.toContain('two-signatures');
    expect([...signatures.querySelectorAll(':scope > span')].map((item) => item.textContent)).toEqual(['Student', 'Advisor', 'Head of Department']);
    expect(element.querySelectorAll('.student-responsibility-list li').length).toBe(3);
  });

  it('General Division student: "General Division", "—" and two signatures, date = today', () => {
    const { info, id, text } = render(generalDivisionForm());
    expect(info()).toEqual([
      ['Student Name', 'Hassan Tarek Amin'],
      ['Student ID', 'ST-2026-0113'],
      ['Level', 'Freshman'],
      ['Department', 'General Division'],
      ['Academic Advisor', '—'],
      ['Advisor Email', '—'],
      ['Cumulative GPA', '—'],
      ['Allowed Credit Hours', '18'],
    ]);
    const signatures = id('registration-form-signatures')!;
    expect(signatures.classList).toContain('two-signatures');
    expect([...signatures.querySelectorAll(':scope > span')].map((item) => item.textContent)).toEqual(['Student', 'Advisor']);
    expect(text('text-registration-date')).toBe('15 October 2026');
  });

  describe('advisor decision (D37)', () => {
    it('Approved: info notice with the approval text, hidden when printing', () => {
      const { id, text } = render({ ...juniorForm(), decision: 'Approved' });
      expect(text('notice-advisor-approved')).toBe(DECISION_APPROVED_TEXT);
      expect(id('notice-advisor-approved')!.classList).toContain('notice-info');
      expect(id('notice-advisor-approved')!.classList).toContain('no-print');
      expect(id('notice-advisor-changes')).toBeNull();
    });

    it('ChangesRequested: warning notice with the advisor note on the next line', () => {
      const { id, text } = render({ ...juniorForm(), decision: 'ChangesRequested', advisorNote: 'Replace IS 330 with AI 220.' });
      expect(id('notice-advisor-changes')!.classList).toContain('notice-warn');
      expect(text('notice-advisor-changes')).toBe(`${DECISION_CHANGES_TEXT}Replace IS 330 with AI 220.`);
      expect(text('text-advisor-note')).toBe('Replace IS 330 with AI 220.');
    });

    it.each([['AwaitingSignature'], [null]])('%s: no notice', (decision) => {
      const { id } = render({ ...juniorForm(), decision: decision as RegistrationForm['decision'] });
      expect(id('notice-advisor-approved')).toBeNull();
      expect(id('notice-advisor-changes')).toBeNull();
    });
  });

  describe('printing', () => {
    it('print block 25: the Student Responsibility title, its list and the signatures sit in one closing block', () => {
      const { q } = render();
      const closing = q('.student-form-closing')!;
      expect([...closing.children].map((item) => item.classList[0])).toEqual(['student-document-section-title', 'responsibility-list', 'signature-grid']);
      expect(closing.querySelector('h2')!.textContent).toBe('Student Responsibility');
      expect(closing.parentElement!.classList).toContain('student-registration-document');
    });

    it('Print and Download PDF both open the print dialog when allowed', () => {
      const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
      const { id } = render();
      id('button-print-registration-form')!.click();
      id('button-download-registration-pdf')!.click();
      expect(print).toHaveBeenCalledTimes(2);
      expect(id('tag-printing-disabled')).toBeNull();
      print.mockRestore();
    });

    it('shows the locked tag when printing is turned off', () => {
      const { id, text } = render(juniorForm(), { print: false });
      expect(id('button-print-registration-form')).toBeNull();
      expect(id('button-download-registration-pdf')).toBeNull();
      expect(text('tag-printing-disabled')).toBe('Printing disabled by the University Admin');
    });
  });

  it('shows the load error with a retry button', () => {
    const { text, id } = render('error');
    expect(text('text-registration-form-error')).toBe(REGISTRATION_FORM_LOAD_ERROR);
    expect(id('button-registration-form-retry')).not.toBeNull();
  });
});
