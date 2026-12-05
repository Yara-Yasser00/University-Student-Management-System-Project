import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CurrentTerm } from '../../models';
import { ApiClient } from '../api/api-client';

@Injectable({ providedIn: 'root' })
export class TermService {
  private readonly api = inject(ApiClient);

  current(): Observable<CurrentTerm> {
    return this.api.get<CurrentTerm>('/terms/current');
  }
}
