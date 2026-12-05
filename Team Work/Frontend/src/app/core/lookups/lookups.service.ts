import { Injectable, inject, signal } from '@angular/core';
import { CollegeLookup } from '../../models';
import { ApiClient } from '../api/api-client';

@Injectable({ providedIn: 'root' })
export class LookupsService {
  private readonly api = inject(ApiClient);
  private readonly collegeList = signal<readonly CollegeLookup[] | null>(null);
  private collegesRequested = false;

  readonly colleges = this.collegeList.asReadonly();

  loadColleges(): void {
    if (this.collegesRequested) return;
    this.collegesRequested = true;
    this.api.get<CollegeLookup[]>('/lookups/colleges').subscribe({
      next: (items) => this.collegeList.set(Array.isArray(items) ? items : []),
      error: () => (this.collegesRequested = false),
    });
  }

  collegeName(collegeCode: string | null): string | null {
    if (!collegeCode) return null;
    return this.collegeList()?.find((college) => college.collegeCode === collegeCode)?.nameEn ?? null;
  }
}
