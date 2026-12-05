import { Component, computed, effect, input, signal } from '@angular/core';

export interface AnimatedValueParts {
  prefix: string;
  target: number;
  decimals: number;
  grouped: boolean;
  suffix: string;
}

export function parseAnimatedValue(value: string): AnimatedValueParts | null {
  const match = /^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/.exec(value);
  if (!match) return null;
  const [, prefix, numberText, suffix] = match;
  if (/[\d:]/.test(suffix) || /^0\d/.test(numberText)) return null;
  const target = Number(numberText.replace(/,/g, ''));
  if (Number.isNaN(target)) return null;
  return {
    prefix,
    target,
    decimals: numberText.includes('.') ? numberText.split('.')[1].length : 0,
    grouped: numberText.includes(','),
    suffix,
  };
}

export function formatAnimatedValue(parts: AnimatedValueParts, current: number): string {
  const shown = parts.grouped ? Math.round(current).toLocaleString('en-US') : current.toFixed(parts.decimals);
  return `${parts.prefix}${shown}${parts.suffix}`;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

@Component({
  selector: 'app-animated-value',
  template: `{{ text() }}`,
  styles: ':host { display: contents; }',
})
export class AnimatedValue {
  readonly value = input.required<string>();
  readonly duration = input(1200);

  private readonly parts = computed(() => parseAnimatedValue(this.value()));
  private readonly current = signal(0);

  protected readonly text = computed(() => {
    const parts = this.parts();
    return parts ? formatAnimatedValue(parts, this.current()) : this.value();
  });

  constructor() {
    effect((onCleanup) => {
      const parts = this.parts();
      const duration = this.duration();
      if (!parts) return;
      if (prefersReducedMotion() || typeof requestAnimationFrame === 'undefined') {
        this.current.set(parts.target);
        return;
      }
      this.current.set(0);
      const start = performance.now();
      let frame = 0;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        this.current.set(parts.target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}
