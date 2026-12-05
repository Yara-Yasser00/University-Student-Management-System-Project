import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ErrorScreenService } from './core/errors/error-screen.service';
import { ErrorScreen } from './shared/error-screen/error-screen';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ErrorScreen],
  templateUrl: './app.html',
})
export class App {
  private readonly errorScreen = inject(ErrorScreenService);
  protected readonly centredError = computed(() => (this.errorScreen.inShell() ? null : this.errorScreen.current()));
}
