import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

export const DOCUMENT_DESIGN_WIDTH = 780;

export function fitScale(available: number, design: number = DOCUMENT_DESIGN_WIDTH): number {
  if (!(available > 0) || !(design > 0)) return 1;
  return Math.min(1, available / design);
}

@Directive({
  selector: '[appFitScale]',
  host: { class: 'doc-fit' },
})
export class FitScale {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    this.host.style.setProperty('--doc-design-width', `${DOCUMENT_DESIGN_WIDTH}px`);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.update();
      let frame = 0;
      const schedule = () => {
        if (frame) return;
        frame = requestAnimationFrame(() => { frame = 0; this.update(); });
      };
      window.addEventListener('orientationchange', schedule);
      let observer: ResizeObserver | null = null;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(schedule);
        observer.observe(this.host);
        if (this.host.firstElementChild) observer.observe(this.host.firstElementChild);
      }
      destroyRef.onDestroy(() => {
        observer?.disconnect();
        if (frame) cancelAnimationFrame(frame);
        window.removeEventListener('orientationchange', schedule);
      });
    });
  }

  private lastWidth = -1;
  private lastHeight = -1;

  update(): void {
    const width = this.host.clientWidth;
    const sheet = this.host.firstElementChild as HTMLElement | null;
    const height = sheet?.offsetHeight ?? 0;
    if (width === this.lastWidth && height === this.lastHeight) return;
    this.lastWidth = width;
    this.lastHeight = height;
    const scale = fitScale(width);
    this.host.style.setProperty('--doc-scale', String(scale));
    if (sheet) this.host.style.setProperty('--doc-fit-height', `${height * scale}px`);
  }
}
