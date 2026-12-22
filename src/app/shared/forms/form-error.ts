import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { errorCode, errorKey } from '../../core/errors/error-key';

/** Error de la API. `messages` cambia el texto de un código en un formulario concreto. */
@Component({
  selector: 'app-form-error',
  imports: [TranslocoPipe],
  template: `
    @if (error()) {
      <p>{{ key() | transloco }}</p>
    }
  `,
  styles: `
    /* Vacío no ocupa lugar en la rejilla, pero sigue disponible para anunciar el error. */
    :host:not(:has(p)) {
      position: absolute;
    }
    p {
      padding: 0.75rem 1rem;
      border-radius: 8px;
      border-inline-start: 4px solid var(--mat-sys-error);
      background: var(--mat-sys-surface-container);
      color: var(--mat-sys-error);
    }
  `,
  host: { role: 'alert' },
})
export class FormError {
  readonly error = input.required<unknown>();
  readonly messages = input<Record<string, string>>({});
  protected readonly key = computed(
    () => this.messages()[errorCode(this.error()) ?? ''] ?? errorKey(this.error()),
  );
}
