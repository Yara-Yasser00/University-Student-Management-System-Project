import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionsService } from '../../../core/auth/permissions.service';
import { PermissionKey, StudentTranscript } from '../../../models';
import { StudentService } from '../student.service';
import { longDate } from '../student-format';
import {
  NO_TERMS_DETAIL,
  NO_TERMS_HEADING,
  StudentTranscriptPage,
  TRANSCRIPT_DESCRIPTION,
  TRANSCRIPT_LOAD_ERROR,
} from './student-transcript.page';
import { footerGpa, transcriptTermTitle } from './transcript-format';

function sample(): StudentTranscript {
  return {
    student: { loginID: 'ST-2021-0842', nameEn: 'Mariam Khaled Hassan', nationalIDMasked: '•••••••••••••', collegeName: 'Faculty of Computers & Artificial Intelligence', departmentName: 'Information Systems', level: 'Junior', enrollmentDate: '2021-09-19' },
    issuedOn: '2026-12-01',
    terms: [
      { termID: 11, academicYear: '2025/2026', termName: 'First', courses: [{ courseCode: 'CS 101', courseName: 'Introduction to Computing', creditHours: 3, letter: 'A', passed: true }, { courseCode: 'HU 101', courseName: 'Communication Skills', creditHours: 2, letter: 'A−', passed: true }], semesterGPA: 3.55, cumulativeGPA: 3.55 },
      { termID: 12, academicYear: '2025/2026', termName: 'Second', courses: [{ courseCode: 'CS 210', courseName: 'Data Structures', creditHours: 3, letter: 'A−', passed: true }, { courseCode: 'UNI 202', courseName: 'Community Service', creditHours: 0, letter: 'P', passed: true }, { courseCode: 'UNI 203', courseName: 'Volunteer Practicum', creditHours: 0, letter: 'F', passed: false }], semesterGPA: 3.67, cumulativeGPA: 3.61 },
    ],
    cumulativeGPA: 3.61,
    totalEarnedHours: 17,
  };
}

function emptyRecord(): StudentTranscript {
  const data = sample();
  return { ...data, student: { ...data.student, loginID: 'ST-2026-0113', nameEn: 'Hassan Tarek Amin', departmentName: null, level: 'Freshman' }, terms: [], cumulativeGPA: null, totalEarnedHours: 0 };
}

describe('transcript format', () => {
  it('builds the term title and the footer GPA', () => {
    expect(transcriptTermTitle({ termName: 'First', academicYear: '2025/2026' })).toBe('First Term · 2025/2026');
    expect(footerGpa(3.61)).toBe('3.61 / 4.00');
    expect(footerGpa(3.6)).toBe('3.60 / 4.00');
    expect(footerGpa(null)).toBe('—');
  });

  it('D63: the long date is read from the string, the same in any time zone', () => {
    expect(longDate('2021-09-19')).toBe('19 September 2021');
    expect(longDate('2026-12-01')).toBe('1 December 2026');
    const offset = vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    expect(longDate('2021-09-19')).toBe('19 September 2021');
    offset.mockRestore();
  });
});

describe('StudentTranscriptPage', () => {
  function render(data: StudentTranscript | { status: number; code: string; message: string } = sample(), options: { download?: boolean; college?: string | null } = {}) {
    TestBed.configureTestingModule({
      providers: [
        { provide: StudentService, useValue: { getStudentTranscript: () => ('terms' in data ? of(data) : throwError(() => data)) } },
        { provide: PermissionsService, useValue: { can: (key: PermissionKey) => key !== 'student.downloadTranscript' || options.download !== false } },
        { provide: AuthService, useValue: { currentUser: () => ({ collegeCode: options.college === undefined ? 'FCAI' : options.college }) } },
      ],
    });
    const fixture = TestBed.createComponent(StudentTranscriptPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const q = <T extends Element = HTMLElement>(selector: string) => element.querySelector<T>(selector);
    const all = (selector: string) => [...element.querySelectorAll(selector)];
    const id = (testId: string) => q(`[data-testid="${testId}"]`);
    const text = (selector: string) => q(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    return { fixture, element, q, all, id, text };
  }

  it('shows the heading (hidden in print) with its texts', () => {
    const { q, text } = render();
    expect(q('.page-header')?.classList).toContain('no-print');
    expect(text('.page-header .eyebrow')).toBe('Academic record');
    expect(text('.page-header h1')).toBe('Academic Transcript');
    expect(text('.page-description')).toBe(TRANSCRIPT_DESCRIPTION);
    expect(text('[data-testid="text-issue-date"]')).toBe('Issue date: 1 December 2026');
  });

  it('D60: no text says "Sample"', () => {
    const { text, element } = render(sample());
    expect(text('.page-header .eyebrow')).toBe('Academic record');
    expect(text('.page-description')).toBe(TRANSCRIPT_DESCRIPTION);
    expect(text('[data-testid="text-issue-date"]')).toBe('Issue date: 1 December 2026');
    expect(element.textContent).not.toContain('Sample');
  });

  it('shows the header with the HU logo, the title block and the college logo', () => {
    const { all, text } = render();
    expect(all('.student-document-header .document-logo').map((img) => [img.getAttribute('src'), img.getAttribute('alt')])).toEqual([
      ['/img/logo-hu.png', 'Hurghada University'],
      ['/img/logo-fcai.png', 'Faculty of Computers & Artificial Intelligence'],
    ]);
    expect(text('.document-title-block .eyebrow')).toBe('Office of the Registrar');
    expect(text('.document-title-block h2')).toBe('Academic Transcript');
  });

  it('chooses the college logo from the signed-in user college', () => {
    expect(render(sample(), { college: 'TH' }).all('.document-logo')[1].getAttribute('src')).toBe('/img/logo-th.png');
  });

  it('shows the seven info items in order', () => {
    const { all } = render();
    expect(all('.transcript-info > div').map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent])).toEqual([
      ['Student Name', 'Mariam Khaled Hassan'],
      ['Student ID', 'ST-2021-0842'],
      ['National ID', '•••••••••••••'],
      ['College', 'Faculty of Computers & Artificial Intelligence'],
      ['Department', 'Information Systems'],
      ['Level', 'Junior'],
      ['Enrollment Date', '19 September 2021'],
    ]);
  });

  it('D59: one block per term in the API order, letters as sent (P and F), metrics, no score', () => {
    const { all, element } = render();
    const terms = all('.student-transcript-term');
    expect(terms.map((term) => term.querySelector('h3')?.textContent)).toEqual(['First Term · 2025/2026', 'Second Term · 2025/2026']);
    const rows = [...terms[1].querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent));
    expect(rows).toEqual([
      ['CS 210', 'Data Structures', '3', 'A−'],
      ['UNI 202', 'Community Service', '0', 'P'],
      ['UNI 203', 'Volunteer Practicum', '0', 'F'],
    ]);
    expect(terms[0].querySelector('td')?.className).toBe('student-code');
    const metrics = all('.transcript-term-metrics').map((item) => item.textContent?.replace(/\s+/g, ' ').trim());
    expect(metrics).toEqual(['Semester GPA 3.55Cumulative GPA 3.55', 'Semester GPA 3.67Cumulative GPA 3.61']);
    expect(element.textContent).not.toContain('/ 100');
  });

  it('shows the footer and the signature row', () => {
    const { all } = render();
    expect(all('.transcript-footer > div').map((item) => [item.querySelector('span')?.textContent, item.querySelector('strong')?.textContent])).toEqual([
      ['Cumulative GPA', '3.61 / 4.00'],
      ['Total Earned Credit Hours', '17'],
    ]);
    expect(all('.student-transcript-signatures > div').map((item) => [item.className, item.textContent])).toEqual([
      ['signature-line', 'Registrar'],
      ['signature-line', 'College Dean'],
      ['stamp-space', 'College Stamp'],
    ]);
  });

  it('no published term: the empty state, General Division, the footer with "—" and 0, the signatures', () => {
    const { q, all, text } = render(emptyRecord());
    expect(all('.student-transcript-term').length).toBe(0);
    expect(text('.student-transcript .empty-state h3')).toBe(NO_TERMS_HEADING);
    expect(text('.student-transcript .empty-state p')).toBe(NO_TERMS_DETAIL);
    expect(all('.transcript-info strong')[4].textContent).toBe('General Division');
    expect(all('.transcript-footer strong').map((item) => item.textContent)).toEqual(['—', '0']);
    expect(q('.student-transcript-signatures')).not.toBeNull();
  });

  it('D61, D62: with the permission on, both buttons call window.print()', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    const { id } = render();
    expect(id('button-print-transcript')?.className).toBe('btn-secondary');
    expect(id('button-download-transcript')?.className).toBe('btn-primary');
    expect(id('button-print-transcript')?.closest('.action-row')?.classList).toContain('no-print');
    (id('button-print-transcript') as HTMLButtonElement).click();
    (id('button-download-transcript') as HTMLButtonElement).click();
    expect(print).toHaveBeenCalledTimes(2);
    expect(id('tag-transcript-locked')).toBeNull();
    print.mockRestore();
  });

  it('D62: with the permission off, the locked tag replaces the buttons and the document stays', () => {
    const { id, text } = render(sample(), { download: false });
    expect(id('button-print-transcript')).toBeNull();
    expect(id('button-download-transcript')).toBeNull();
    expect(id('tag-transcript-locked')?.className).toContain('controlled-tag no-print');
    expect(text('[data-testid="tag-transcript-locked"]')).toBe('Download disabled by the University Admin');
    expect(id('transcript-document')).not.toBeNull();
  });

  it('shows the error state; a 403 shows the API message with retry', () => {
    expect(render({ status: 500, code: 'unexpected_response', message: 'x' }).id('text-transcript-error')?.textContent).toBe(TRANSCRIPT_LOAD_ERROR);
    TestBed.resetTestingModule();
    const forbidden = render({ status: 403, code: 'permission_disabled', message: 'Turned off.' });
    expect(forbidden.id('text-transcript-error')?.textContent).toBe('Turned off.');
    expect(forbidden.id('button-transcript-retry')).not.toBeNull();
  });

  it('F7: a course with passed false has the failed tone and title; a passed one has none', () => {
    const { element } = render();
    const failed = element.querySelector('[data-testid="text-transcript-letter-12-2"]')!;
    expect([failed.textContent, failed.classList.contains('grade-letter-failed'), failed.getAttribute('title')]).toEqual(['F', true, 'Failed']);
    const passed = element.querySelector('[data-testid="text-transcript-letter-12-1"]')!;
    expect([passed.textContent, passed.classList.contains('grade-letter-failed'), passed.getAttribute('title')]).toEqual(['P', false, 'Passed']);
  });
});
