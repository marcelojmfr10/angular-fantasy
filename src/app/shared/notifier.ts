import { inject, Service } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';
import { errorKey } from '../core/errors/error-key';

/** Avisos breves al pie de la pantalla. */
@Service()
export class Notifier {
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);

  show(key: string, params?: Record<string, unknown>): void {
    this.snackBar.open(this.transloco.translate(key, params), undefined, { duration: 4000 });
  }

  /** Para acciones sin formulario. En un formulario, usar `<app-form-error>`. */
  error(failure: unknown): void {
    this.snackBar.open(
      this.transloco.translate(errorKey(failure)),
      this.transloco.translate('common.close'),
      { duration: 10_000, politeness: 'assertive' },
    );
  }
}
