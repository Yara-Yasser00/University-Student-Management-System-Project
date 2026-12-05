import { TestBed } from '@angular/core/testing';
import { Confirm } from './confirm';

describe('Confirm', () => {
  function render(confirmDisabled: boolean, danger = false) {
    const fixture = TestBed.createComponent(Confirm);
    fixture.componentRef.setInput('title', 'Return results');
    fixture.componentRef.setInput('body', 'Write a reason.');
    fixture.componentRef.setInput('confirmLabel', 'Return results');
    fixture.componentRef.setInput('confirmDisabled', confirmDisabled);
    fixture.componentRef.setInput('danger', danger);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const confirm = element.querySelector<HTMLButtonElement>('[data-testid="button-confirm"]')!;
    return { fixture, element, confirm };
  }

  it('disables the confirm button while confirmDisabled is on', () => {
    expect(render(true).confirm.disabled).toBe(true);
  });

  it('enables the confirm button when confirmDisabled is off and emits confirm and cancel', () => {
    const { fixture, element, confirm } = render(false);
    expect(confirm.disabled).toBe(false);
    const events: string[] = [];
    fixture.componentInstance.confirm.subscribe(() => events.push('confirm'));
    fixture.componentInstance.cancel.subscribe(() => events.push('cancel'));
    confirm.click();
    element.querySelector<HTMLButtonElement>('.btn-secondary')!.click();
    expect(events).toEqual(['confirm', 'cancel']);
  });

  it('uses the danger classes when danger is on', () => {
    const { element, confirm } = render(false, true);
    expect(confirm.classList.contains('ca-danger')).toBe(true);
    expect(element.querySelector('.student-dialog-icon')!.classList.contains('ins-dialog-icon')).toBe(false);
  });

  it('closes on backdrop mouse-down but not on dialog mouse-down', () => {
    const { fixture, element } = render(false);
    let cancelled = 0;
    fixture.componentInstance.cancel.subscribe(() => cancelled++);
    element.querySelector('.student-dialog')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(cancelled).toBe(0);
    element.querySelector('.student-dialog-backdrop')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(cancelled).toBe(1);
  });
});
