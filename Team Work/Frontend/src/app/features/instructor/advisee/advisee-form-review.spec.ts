import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { AdvisorDecisionRequest, AdvisorDecisionResult, RegistrationForm } from '../../../models';
import { InstructorService } from '../instructor.service';
import { adviseeFormSample } from '../instructor.testing';
import { AdviseeFormReview, DECISION_ERROR, FORM_NOT_SAVED } from './advisee-form-review';

describe('AdviseeFormReview', () => {
  let forms: RegistrationForm[];
  let loads: number;
  let sent: AdvisorDecisionRequest[];
  let decideAnswer: () => Observable<AdvisorDecisionResult>;

  function render(...answers: RegistrationForm[]) {
    forms = answers.length ? answers : [adviseeFormSample()];
    loads = 0;
    sent = [];
    decideAnswer = () => of({ decision: 'Approved', advisorNote: null, decidedAt: null });
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { currentUser: () => ({ collegeCode: 'FCAI' }) } },
        {
          provide: InstructorService,
          useValue: {
            adviseeForm: (studentID: number) => {
              expect(studentID).toBe(1);
              return of(forms[Math.min(loads++, forms.length - 1)]);
            },
            decide: (studentID: number, body: AdvisorDecisionRequest) => {
              expect(studentID).toBe(1);
              sent.push(body);
              return decideAnswer();
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(AdviseeFormReview);
    fixture.componentRef.setInput('studentID', 1);
    fixture.componentRef.setInput('term', { academicYear: '2026/2027', termName: 'First' });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim();
    const click = (testId: string) => {
      id<HTMLButtonElement>(testId)!.click();
      fixture.detectChanges();
    };
    const type = (value: string) => {
      const box = id<HTMLTextAreaElement>('input-advisor-note')!;
      box.value = value;
      box.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const footer = () => [...element.querySelectorAll('.ca-modal-foot button')].map((button) => text(button));
    return { fixture, element, id, text, click, type, footer };
  }

  it('shows the dialog and the document: logos, titles, info grid, courses and totals', () => {
    const { id, element, text } = render();
    const dialog = id('panel-advisee-registration-form')!;
    expect(['panel', 'ca-modal', 'ca-modal-wide', 'advisee-form-modal'].every((name) => dialog.classList.contains(name))).toBe(true);
    expect(element.querySelector('.student-dialog-backdrop')).not.toBeNull();
    expect(dialog.querySelector('.ca-modal-head h2')?.textContent).toBe('Registration form review');
    expect(dialog.querySelector('.ca-modal-head .eyebrow')?.textContent).toBe('Academic advising · 2026/2027 · First Term');
    const logos = [...dialog.querySelectorAll<HTMLImageElement>('.document-logo')].map((img) => img.getAttribute('src'));
    expect(logos).toEqual(['/img/logo-hu.png', '/img/logo-fcai.png']);
    expect(text(dialog.querySelector('.document-title-block'))).toBe('HURGHADA UNIVERSITYStudent Registration FormAcademic Year 2026/2027 · First Term');
    const info = [...dialog.querySelectorAll('.advisee-doc-info .detail-item')].map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent]);
    expect(info).toEqual([
      ['Student Name', 'Mariam Khaled Hassan'], ['Student ID', 'ST-2021-0842'], ['Level', 'Junior'], ['Department', 'Information Systems'],
      ['Cumulative GPA', '3.47'], ['Allowed Credit Hours', '21'], ['Academic Advisor', 'Dr. Amr Nassar'], ['Advisor Email', 'amr.nassar@hurghada.edu'],
    ]);
    const rows = [...dialog.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => text(cell)));
    expect(rows).toEqual([['IS 301', 'Database Systems', 'Section 2', '3'], ['STA 201', 'Applied Statistics', '—', '3']]);
    expect(text(id('text-form-total-hours'))).toBe('6 / 21');
    expect(text(id('text-form-course-count'))).toBe('2');
  });

  it('three signatures with a department, two (and `two-signatures`) for General Division', () => {
    const three = render().id('advisee-form-signatures')!;
    expect([...three.querySelectorAll('small')].map((item) => item.textContent)).toEqual(['Student', 'Academic Advisor', 'Head of Department']);
    expect(three.classList.contains('two-signatures')).toBe(false);
    expect(three.querySelector('.advisee-sign-line')?.textContent).toBe('Mariam Khaled Hassan');
    TestBed.resetTestingModule();
    const general = adviseeFormSample({ student: { ...adviseeFormSample().student, departmentName: null, headOfDepartmentName: null } });
    const { id } = render(general);
    const two = id('advisee-form-signatures')!;
    expect([...two.querySelectorAll('small')].map((item) => item.textContent)).toEqual(['Student', 'Academic Advisor']);
    expect(two.classList.contains('two-signatures')).toBe(true);
    expect(id('panel-advisee-registration-form')!.querySelectorAll('.advisee-doc-info strong')[3].textContent).toBe('General Division');
  });

  it('AwaitingSignature: the wait block, an empty advisor line and Request changes, Approve and sign (no Print: Yara, 4 Dec 2026)', () => {
    const { id, text, footer } = render();
    expect(id('advisee-review')?.classList.contains('advisee-review-wait')).toBe(true);
    expect(text(id('text-advisor-decision'))).toBe('Awaiting advisor signature');
    expect(text(id('text-advisor-signature'))).toBe('');
    expect(footer()).toEqual(['Request changes', 'Approve and sign']);
  });

  it('Approve and sign sends Approved with a null note, then reloads: the ok block and the signature line', () => {
    const approved = adviseeFormSample({ decision: 'Approved', decidedAt: '2026-12-01T09:15:00.000Z' });
    const { click, id, text, footer } = render(adviseeFormSample(), approved);
    click('button-approve-form');
    expect(sent).toEqual([{ decision: 'Approved', note: null }]);
    expect(loads).toBe(2);
    expect(id('advisee-review')?.classList.contains('advisee-review-ok')).toBe(true);
    expect(text(id('text-advisor-decision'))).toBe('Approved by advisor');
    expect(text(id('text-advisor-signature'))).toBe('Dr. Amr Nassar · 01 Dec 2026');
    expect(id('text-advisor-signature')?.querySelector('svg')).not.toBeNull();
    expect(text(id('text-decision-date'))).toBe('01 Dec 2026');
    expect(footer()).toEqual(['Undo decision', 'Done']);
  });

  it('Request changes: the note box, "Send to student" disabled until text, max 500; sends the note and reloads', () => {
    const changed = adviseeFormSample({ decision: 'ChangesRequested', advisorNote: 'Remove IS 330.', decidedAt: '2026-12-01T09:15:00.000Z' });
    const { click, id, type, text, footer } = render(adviseeFormSample(), changed);
    click('button-request-changes');
    const box = id<HTMLTextAreaElement>('input-advisor-note')!;
    expect(box.getAttribute('placeholder')).toBe('Example: Remove IS 330 and register MTH 220 first.');
    expect(box.getAttribute('maxlength')).toBe('500');
    expect(footer()).toEqual(['Cancel', 'Send to student']);
    expect(id<HTMLButtonElement>('button-send-changes')!.disabled).toBe(true);
    type('   ');
    expect(id<HTMLButtonElement>('button-send-changes')!.disabled).toBe(true);
    type('  Remove IS 330.  ');
    expect(id<HTMLButtonElement>('button-send-changes')!.disabled).toBe(false);
    click('button-send-changes');
    expect(sent).toEqual([{ decision: 'ChangesRequested', note: 'Remove IS 330.' }]);
    expect(id('input-advisor-note')).toBeNull();
    expect(id('advisee-review')?.classList.contains('advisee-review-warn')).toBe(true);
    expect(text(id('text-advisor-decision'))).toBe('Changes requested');
    expect(text(id('text-advisor-note'))).toBe('Note to student: Remove IS 330.');
    expect(text(id('text-advisor-signature'))).toBe('');
  });

  it('Cancel closes the note box without a call', () => {
    const { click, id, element, footer, fixture } = render();
    click('button-request-changes');
    [...element.querySelectorAll<HTMLButtonElement>('.ca-modal-foot button')][0].click();
    fixture.detectChanges();
    expect(id('input-advisor-note')).toBeNull();
    expect(sent).toEqual([]);
    expect(footer()).toEqual(['Request changes', 'Approve and sign']);
  });

  it('Undo sends AwaitingSignature with a null note and reloads', () => {
    const approved = adviseeFormSample({ decision: 'Approved', decidedAt: '2026-12-01T09:15:00.000Z' });
    const { click, id, text, footer } = render(approved, adviseeFormSample());
    click('button-undo-review');
    expect(sent).toEqual([{ decision: 'AwaitingSignature', note: null }]);
    expect(text(id('text-advisor-decision'))).toBe('Awaiting advisor signature');
    expect(text(id('text-advisor-signature'))).toBe('');
    expect(footer()).toEqual(['Request changes', 'Approve and sign']);
  });

  it('a 400 fieldErrors.note shows under the box and keeps it open', () => {
    const { click, id, type, text } = render();
    decideAnswer = () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Check', fieldErrors: { note: 'Write what the student should change.' } }));
    click('button-request-changes');
    type('x');
    click('button-send-changes');
    expect(text(id('error-input-advisor-note'))).toBe('Write what the student should change.');
    expect(id('input-advisor-note')).not.toBeNull();
  });

  it('F3.5: a 400 fieldErrors.decision, or fieldErrors.note with no note box open, shows in the pop-up notice', () => {
    const { click, id, text } = render();
    decideAnswer = () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Check the decision.', fieldErrors: { decision: 'Choose a valid decision.' } }));
    click('button-approve-form');
    expect(text(id('text-advisee-decision-error'))).toBe('Choose a valid decision.');
    decideAnswer = () => throwError(() => ({ status: 400, code: 'validation_error', message: 'Check the highlighted fields.', fieldErrors: { note: 'The note must be 500 characters or fewer.' } }));
    click('button-approve-form');
    expect(text(id('text-advisee-decision-error'))).toBe('The note must be 500 characters or fewer.');
    expect(id('error-input-advisor-note')).toBeNull();
  });

  it('a failed call shows the API message inside the pop-up; buttons are disabled while it runs', () => {
    const { click, id, text, fixture, element } = render();
    let finish!: (value: AdvisorDecisionResult) => void;
    decideAnswer = () => new Observable((subscriber) => {
      finish = (value) => {
        subscriber.next(value);
        subscriber.complete();
      };
    });
    click('button-approve-form');
    expect([...element.querySelectorAll<HTMLButtonElement>('.ca-modal-foot button')].every((button) => button.disabled)).toBe(true);
    finish({ decision: 'Approved', advisorNote: null, decidedAt: null });
    fixture.detectChanges();
    decideAnswer = () => throwError(() => ({ status: 404, code: 'not_found', message: 'This student has not saved a registration form for this term.' }));
    click('button-approve-form');
    expect(text(id('text-advisee-decision-error'))).toBe('This student has not saved a registration form for this term.');
    expect(id('panel-advisee-registration-form')).not.toBeNull();
    decideAnswer = () => throwError(() => ({}));
    click('button-approve-form');
    expect(text(id('text-advisee-decision-error'))).toBe(DECISION_ERROR);
  });

  it('decision null (never saved): a short notice and Done only, no crash', () => {
    const { id, text, footer, element } = render(adviseeFormSample({ decision: null, courses: [], registeredHours: 0, savedAt: null }));
    expect(text(id('text-advisee-form-not-saved'))).toBe(FORM_NOT_SAVED);
    expect(element.querySelector('.advisee-doc')).toBeNull();
    expect(footer()).toEqual(['Done']);
  });

  it('Done and the close button emit closed', () => {
    const { fixture, element } = render(adviseeFormSample({ decision: 'Approved', decidedAt: '2026-12-01T09:15:00.000Z' }));
    let closed = 0;
    fixture.componentInstance.closed.subscribe(() => closed++);
    [...element.querySelectorAll<HTMLButtonElement>('.ca-modal-foot button')].find((button) => button.textContent?.trim() === 'Done')!.click();
    element.querySelector<HTMLButtonElement>('.ca-modal-head .icon-button')!.click();
    expect(closed).toBe(2);
  });
});
