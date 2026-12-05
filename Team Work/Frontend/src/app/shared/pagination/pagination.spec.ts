import { TestBed } from '@angular/core/testing';
import { Pagination } from './pagination';

describe('Pagination', () => {
  function render(page: number, pages: number) {
    const fixture = TestBed.createComponent(Pagination);
    fixture.componentRef.setInput('page', page);
    fixture.componentRef.setInput('pages', pages);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(element.querySelectorAll('button'));
    return { fixture, element, buttons };
  }

  it('is hidden when there is one page or fewer', () => {
    expect(render(1, 1).element.querySelector('.ca-pagination')).toBeNull();
    expect(render(1, 0).element.querySelector('.ca-pagination')).toBeNull();
  });

  it('disables Previous on the first page and Next on the last page', () => {
    const first = render(1, 5).buttons;
    expect(first[0].textContent?.trim()).toBe('Previous');
    expect(first[0].disabled).toBe(true);
    expect(first[first.length - 1].disabled).toBe(false);

    const last = render(5, 5).buttons;
    expect(last[0].disabled).toBe(false);
    expect(last[last.length - 1].textContent?.trim()).toBe('Next');
    expect(last[last.length - 1].disabled).toBe(true);
  });

  it('shows one button per page, marks the current one and emits the chosen page', () => {
    const { fixture, buttons } = render(2, 5);
    const pageButtons = buttons.filter((button) => button.classList.contains('ca-page'));
    expect(pageButtons.length).toBe(5);
    expect(pageButtons[1].classList.contains('active')).toBe(true);

    const chosen: number[] = [];
    fixture.componentInstance.pageChange.subscribe((page) => chosen.push(page));
    pageButtons[3].click();
    buttons[0].click();
    buttons[buttons.length - 1].click();
    expect(chosen).toEqual([4, 1, 3]);
  });
});
