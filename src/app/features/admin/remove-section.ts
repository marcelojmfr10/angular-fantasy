import { Component, inject, input, output, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { confirm } from '../../shared/confirm-dialog';
import { FormError } from '../../shared/forms/form-error';
import { Notifier } from '../../shared/notifier';
import { AdminApi } from './admin-api';

/** Eliminar un registro, con confirmación. */
@Component({
  selector: 'app-remove-section',
  imports: [FormError, MatButton, TranslocoDirective],
  template: `
    <section aria-labelledby="remove-title" *transloco="let t">
      <h2 id="remove-title">{{ t(action()) }}</h2>
      <p class="hint">{{ t(hint()) }}</p>
      <app-form-error [error]="error()" [messages]="{ ERR002: inUse() }" />
      <button matButton="outlined" class="danger" type="button" (click)="remove()">
        {{ t(action()) }}
      </button>
    </section>
  `,
  styles: `
    section {
      display: grid;
      gap: 0.75rem;
    }
  `,
})
export class RemoveSection {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly transloco = inject(TranslocoService);

  readonly name = input.required<string>();
  /** Dirección del registro en la API. */
  readonly url = input.required<string>();
  /** Claves de traducción. */
  readonly action = input.required<string>();
  readonly hint = input.required<string>();
  readonly inUse = input('errors.ERR002');
  readonly removed = output();
  protected readonly error = signal<unknown>(null);

  protected async remove(): Promise<void> {
    const accepted = await confirm(this.dialog, {
      title: this.transloco.translate('admin.removeTitle', { name: this.name() }),
      text: this.transloco.translate('admin.removeText'),
      action: this.transloco.translate(this.action()),
    });
    if (!accepted) return;
    this.error.set(null);
    try {
      await firstValueFrom(this.api.remove(this.url()));
      this.notifier.show('admin.removed', { name: this.name() });
      this.removed.emit();
    } catch (failure) {
      this.error.set(failure);
    }
  }
}
