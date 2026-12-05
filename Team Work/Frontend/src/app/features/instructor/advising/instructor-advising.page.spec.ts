import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdviseeList } from '../../../models';
import { InstructorService } from '../instructor.service';
import { adviseeListSample } from '../instructor.testing';
import { ADVISING_LOAD_ERROR, InstructorAdvisingPage } from './instructor-advising.page';

describe('InstructorAdvisingPage', () => {
  let calls: number;

  function render(answer: AdviseeList | { status: number; code: string; message: string } = adviseeListSample()) {
    calls = 0;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: InstructorService,
          useValue: {
            advisees: () => {
              calls++;
              return 'advisees' in answer ? of(answer) : throwError(() => answer);
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(InstructorAdvisingPage);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const id = <T extends Element = HTMLElement>(testId: string) => element.querySelector<T>(`[data-testid="${testId}"]`);
    const rows = () => [...element.querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')].map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim()));
    const search = (value: string) => {
      const input = id<HTMLInputElement>('input-advisee-search')!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const tab = (level: string) => {
      id<HTMLButtonElement>(`tab-advising-${level}`)!.click();
      fixture.detectChanges();
    };
    return { fixture, element, id, rows, search, tab };
  }

  it('shows the prototype heading', () => {
    const { element } = render();
    expect(element.querySelector('.page-header .eyebrow')?.textContent).toBe('Instructor workspace');
    expect(element.querySelector('.page-header h1')?.textContent).toBe('Academic Advising');
    expect(element.querySelector('.page-description')?.textContent).toBe('Students assigned to you as academic advisor, grouped by level.');
  });

  it('shows the tab badges from levelCounts (not counted in the browser), Junior by default (D75)', () => {
    const { element, id } = render();
    const tabs = [...element.querySelectorAll('.level-tabs button')];
    expect(tabs.map((tab) => [tab.childNodes[0].textContent, tab.querySelector('small')?.textContent])).toEqual([['Freshman', '2'], ['Sophomore', '4'], ['Junior', '8'], ['Senior', '3']]);
    expect(id('tab-advising-junior')?.classList.contains('active')).toBe(true);
    expect(id('tab-advising-junior')?.getAttribute('aria-selected')).toBe('true');
    expect(id('text-advisee-count')?.textContent).toBe('3 advisees');
  });

  it('D75: without Junior advisees the first level with advisees opens', () => {
    const { id } = render(adviseeListSample({ levelCounts: { Freshman: 0, Sophomore: 4, Junior: 0, Senior: 3 } }));
    expect(id('tab-advising-sophomore')?.classList.contains('active')).toBe(true);
  });

  it('shows the Junior rows with API values only: department, GPA, credits, attendance pill, this term', () => {
    const { rows, element } = render();
    expect(rows()[0]).toEqual(['Mariam Khaled HassanST-2021-0842', 'Information Systems', '3.47', '72 / 132', '91%', 'Registered', 'Open']);
    expect(rows()[2]).toEqual(['Youssef Ibrahim SalehST-2021-0587', 'Information Systems', '3.14', '77 / 132', '74%', 'Not registered', 'Open']);
    const pills = element.querySelectorAll('tbody tr:nth-child(3) .status-pill');
    expect(pills[0].classList.contains('status-danger')).toBe(true);
    expect(pills[1].classList.contains('status-neutral')).toBe(true);
    expect(element.querySelector('tbody tr td.nowrap')?.textContent).toBe('72 / 132');
  });

  it('shows "General Division" and dashes for a null department, GPA and attendance (no pill)', () => {
    const { rows, tab, element, id } = render();
    tab('freshman');
    expect(rows()).toEqual([['Marwan Tamer BadrST-2023-1352', 'General Division', '—', '0 / 132', '—', 'Registered', 'Open']]);
    expect(element.querySelectorAll('tbody tr td:nth-child(5) .status-pill').length).toBe(0);
    expect(id('text-advisee-count')?.textContent).toBe('1 advisee');
  });

  it('searches by name and by ID inside the active tab; the empty state shows when nothing matches', () => {
    const { rows, search, element, id } = render();
    search('salma');
    expect(rows().map((row) => row[0])).toEqual(['Salma Younis MagedST-2021-0721']);
    search('ST-2021-0587');
    expect(rows().map((row) => row[0])).toEqual(['Youssef Ibrahim SalehST-2021-0587']);
    search('Dina');
    expect(rows()).toEqual([]);
    expect(element.querySelector('.empty-state h3')?.textContent).toBe('No advisees found');
    expect(element.querySelector('.empty-state p')?.textContent).toBe('Try another level or search term.');
    expect(id('text-advisee-count')?.textContent).toBe('0 advisees');
  });

  it('Open goes to /instructor/advising/<studentID>', () => {
    const { id } = render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    id<HTMLButtonElement>('button-open-advisee-1')!.click();
    expect(navigate).toHaveBeenCalledWith('/instructor/advising/1');
  });

  it('D79: 403 permission_disabled shows the sentence of View advisee records and Try again (Yara, 4 Dec 2026)', () => {
    const { id, element, fixture } = render({ status: 403, code: 'permission_disabled', message: 'This action is turned off by the university administration.' });
    expect(id('text-advising-error')?.textContent).toBe('Viewing advisee records is turned off by the University Admin.');
    expect(element.querySelector('.level-tabs')).toBeNull();
    id<HTMLButtonElement>('button-advising-retry')!.click();
    fixture.detectChanges();
    expect(calls).toBe(2);
  });

  it('another error shows the general message', () => {
    expect(render({ status: 500, code: 'server_error', message: 'x' }).id('text-advising-error')?.textContent).toBe(ADVISING_LOAD_ERROR);
  });
});
