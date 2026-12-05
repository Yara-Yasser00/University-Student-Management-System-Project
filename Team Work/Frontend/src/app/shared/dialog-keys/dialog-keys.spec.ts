import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Confirm } from '../confirm/confirm';
import { DialogKeys } from './dialog-keys';

@Component({
  imports: [DialogKeys],
  template: `
    <section role="dialog" appDialogKeys (dialogEscape)="closed.set(closed() + 1)">
      <button data-testid="close">Close</button>
      <input data-testid="locked" disabled />
      <input data-testid="first" />
      <button data-testid="save">Save</button>
    </section>
  `,
})
class FormDialogHost {
  readonly closed = signal(0);
}

@Component({
  imports: [Confirm],
  template: `<app-confirm title="Delete?" body="Sure?" confirmLabel="Delete" (cancel)="cancelled.set(true)" (confirm)="confirmed.set(true)" />`,
})
class ConfirmHost {
  readonly cancelled = signal(false);
  readonly confirmed = signal(false);
}

const key = (target: Element, name: string, shiftKey = false) => {
  const event = new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

describe('DialogKeys', () => {
  it('focuses the first enabled field, keeps Tab inside, and emits dialogEscape', async () => {
    const fixture = TestBed.createComponent(FormDialogHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    document.body.appendChild(element);
    const get = (id: string) => element.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
    get('first').focus();
    expect(document.activeElement).toBe(get('first'));

    get('save').focus();
    const forward = key(get('save'), 'Tab');
    expect(forward.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get('close'));

    const back = key(get('close'), 'Tab', true);
    expect(back.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(get('save'));

    get('first').focus();
    expect(key(get('first'), 'Tab').defaultPrevented).toBe(false);

    key(get('first'), 'Escape');
    expect(fixture.componentInstance.closed()).toBe(1);
    element.remove();
  });

  it('the first enabled field gets the focus when the pop-up opens', async () => {
    const fixture = TestBed.createComponent(FormDialogHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
    expect((document.activeElement as HTMLElement).getAttribute('data-testid')).toBe('first');
    (fixture.nativeElement as HTMLElement).remove();
  });

  it('Escape on the shared Confirm cancels it', () => {
    const fixture = TestBed.createComponent(ConfirmHost);
    fixture.detectChanges();
    key((fixture.nativeElement as HTMLElement).querySelector('[data-testid="button-confirm"]')!, 'Escape');
    expect(fixture.componentInstance.cancelled()).toBe(true);
    expect(fixture.componentInstance.confirmed()).toBe(false);
  });
});
