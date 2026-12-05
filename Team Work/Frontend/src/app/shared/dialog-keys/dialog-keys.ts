import { Directive, ElementRef, afterNextRender, inject, output } from '@angular/core';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const FIELD = 'input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled])';

@Directive({
  selector: '[appDialogKeys]',
  host: { '(keydown)': 'onKeydown($event)' },
})
export class DialogKeys {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly dialogEscape = output<void>();

  constructor() {
    afterNextRender(() => {
      const dialog = this.host.nativeElement;
      if (dialog.contains(document.activeElement)) return;
      const first = dialog.querySelector<HTMLElement>(FIELD) ?? this.focusables()[0];
      first?.focus();
    });
  }

  private focusables(): HTMLElement[] {
    return [...this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE)];
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.dialogEscape.emit();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = this.focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !this.host.nativeElement.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !this.host.nativeElement.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }
}
