import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DOCUMENT_DESIGN_WIDTH, FitScale, fitScale } from './fit-scale';

describe('fitScale', () => {
  it('scales down below the design width', () => {
    expect(fitScale(390)).toBeCloseTo(390 / DOCUMENT_DESIGN_WIDTH, 6);
    expect(fitScale(390, 780)).toBe(0.5);
  });

  it('is 1 at the design width and never scales up above it', () => {
    expect(fitScale(DOCUMENT_DESIGN_WIDTH)).toBe(1);
    expect(fitScale(1440)).toBe(1);
  });

  it('is 1 when the width is not known yet', () => {
    expect(fitScale(0)).toBe(1);
    expect(fitScale(Number.NaN)).toBe(1);
  });
});

@Component({
  imports: [FitScale],
  template: `<div appFitScale><section class="sheet">Document</section></div>`,
})
class Host {}

describe('FitScale directive', () => {
  let callbacks: (() => void)[];
  const original = globalThis.ResizeObserver;
  const originalFrame = globalThis.requestAnimationFrame;

  beforeEach(() => {
    callbacks = [];
    globalThis.ResizeObserver = class {
      constructor(callback: () => void) { callbacks.push(callback); }
      observe(): void {}
      disconnect(): void {}
      unobserve(): void {}
    } as unknown as typeof ResizeObserver;
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => { cb(0); return 0; }) as typeof requestAnimationFrame;
  });
  afterEach(() => {
    globalThis.ResizeObserver = original;
    globalThis.requestAnimationFrame = originalFrame;
  });

  async function render(width: number, height: number) {
    const fixture = TestBed.createComponent(Host);
    const wrapper = fixture.nativeElement.querySelector('[appFitScale]') as HTMLElement;
    const sheet = wrapper.querySelector('.sheet') as HTMLElement;
    let currentWidth = width;
    let currentHeight = height;
    Object.defineProperty(wrapper, 'clientWidth', { get: () => currentWidth });
    Object.defineProperty(sheet, 'offsetHeight', { get: () => currentHeight });
    fixture.detectChanges();
    await fixture.whenStable();
    const resize = (next: number, nextHeight = currentHeight) => { currentWidth = next; currentHeight = nextHeight; callbacks.forEach((cb) => cb()); };
    const vars = () => ({ scale: Number(wrapper.style.getPropertyValue('--doc-scale')), height: wrapper.style.getPropertyValue('--doc-fit-height'), design: wrapper.style.getPropertyValue('--doc-design-width') });
    const orientation = (next: number) => { currentWidth = next; window.dispatchEvent(new Event('orientationchange')); };
    return { wrapper, resize, orientation, vars };
  }

  it('sets the design width, the scale and the scaled height on the wrapper (below the design width)', async () => {
    const { wrapper, vars } = await render(390, 1000);
    expect(wrapper.classList).toContain('doc-fit');
    expect(vars().design).toBe(`${DOCUMENT_DESIGN_WIDTH}px`);
    expect(vars().scale).toBeCloseTo(390 / DOCUMENT_DESIGN_WIDTH, 6);
    expect(vars().height).toBe(`${1000 * (390 / DOCUMENT_DESIGN_WIDTH)}px`);
  });

  it('keeps scale 1 and the full height at or above the design width', async () => {
    expect((await render(DOCUMENT_DESIGN_WIDTH, 900)).vars()).toMatchObject({ scale: 1, height: '900px' });
    expect((await render(1200, 900)).vars()).toMatchObject({ scale: 1, height: '900px' });
  });

  it('follows a change of the container width', async () => {
    const { resize, vars } = await render(1200, 800);
    resize(DOCUMENT_DESIGN_WIDTH / 2);
    expect(vars()).toMatchObject({ scale: 0.5, height: '400px' });
    resize(1000);
    expect(vars()).toMatchObject({ scale: 1, height: '800px' });
  });

  it('follows a change of the document height (data loaded) at the same width', async () => {
    const { resize, vars } = await render(390, 1000);
    resize(390, 1200);
    expect(vars().height).toBe(`${1200 * (390 / DOCUMENT_DESIGN_WIDTH)}px`);
  });

  it('follows an orientation change', async () => {
    const { orientation, vars } = await render(390, 1000);
    orientation(DOCUMENT_DESIGN_WIDTH / 2);
    expect(vars()).toMatchObject({ scale: 0.5, height: '500px' });
  });

  it('does not write the variables again when nothing changed (no ResizeObserver loop)', async () => {
    const { wrapper, resize } = await render(390, 1000);
    const spy = vi.spyOn(wrapper.style, 'setProperty');
    resize(390);
    expect(spy).not.toHaveBeenCalled();
  });
});
