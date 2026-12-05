import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

export interface ShownError {
  error: unknown;
}

@Injectable({ providedIn: 'root' })
export class ErrorScreenService {
  private readonly shown = signal<ShownError | null>(null);
  private readonly openShells = signal(0);

  readonly current = this.shown.asReadonly();
  readonly inShell = computed(() => this.openShells() > 0);

  constructor() {
    inject(Router)
      .events.pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.clear());
  }

  private showing = false;

  show(error: unknown): void {
    if (this.shown() || this.showing) return;
    this.showing = true;
    setTimeout(() => {
      this.showing = false;
      if (!this.shown()) this.shown.set({ error });
    });
  }

  clear(): void {
    this.shown.set(null);
  }

  shellOpened(): void {
    this.openShells.update((count) => count + 1);
  }

  shellClosed(): void {
    this.openShells.update((count) => Math.max(0, count - 1));
  }
}
