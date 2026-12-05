import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  template: `
    @if (pages() > 1) {
      <div class="ca-pagination">
        <button class="btn-ghost" [disabled]="page() === 1" (click)="pageChange.emit(page() - 1)">Previous</button>
        @for (number of numbers(); track number) {
          <button class="ca-page" [class.active]="page() === number" (click)="pageChange.emit(number)">{{ number }}</button>
        }
        <button class="btn-ghost" [disabled]="page() === pages()" (click)="pageChange.emit(page() + 1)">Next</button>
      </div>
    }
  `,
  styles: ':host { display: contents; }',
})
export class Pagination {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly pageChange = output<number>();
  protected readonly numbers = computed(() => Array.from({ length: Math.max(0, this.pages()) }, (_, index) => index + 1));
}
