import { Signal, computed } from '@angular/core';
import { injectTermLabel } from '../college-admin/college-context';

export function injectUniversityEyebrow(): Signal<string> {
  const term = injectTermLabel();
  return computed(() => ['Hurghada University', term()].filter(Boolean).join(' · '));
}
