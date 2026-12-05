import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, Injectable, Injector, inject } from '@angular/core';
import { isApiError } from '../api/api-error';
import { ErrorScreenService } from './error-screen.service';

@Injectable()
export class AppErrorHandler implements ErrorHandler {
  private readonly injector = inject(Injector);

  handleError(error: unknown): void {
    console.error(error);
    if (isApiError(error) || error instanceof HttpErrorResponse) return;
    this.injector.get(ErrorScreenService).show(error);
  }
}
