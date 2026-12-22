import { Component, DOCUMENT, effect, inject } from '@angular/core';
import { AuthStore } from './core/auth/auth-store';
import { Shell } from './layout/shell';

@Component({
  imports: [Shell],
  selector: 'app-root',
  template: '<app-shell />',
})
export class App {
  constructor() {
    const auth = inject(AuthStore);
    const location = inject(DOCUMENT).location;
    // Empezar de cero descarta los datos de la cuenta anterior y vuelve a pasar por los guards.
    effect(() => {
      if (auth.replacedElsewhere()) location.reload();
    });
  }
}
