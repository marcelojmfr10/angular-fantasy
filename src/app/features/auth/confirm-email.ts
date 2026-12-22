import { Component, inject, input, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { FormError } from '../../shared/forms/form-error';

/**
 * Enlace del correo. Se confirma con un botón porque el token es de un solo uso y algunos
 * filtros de correo abren los enlaces antes que la persona.
 */
@Component({
  selector: 'app-confirm-email',
  imports: [FormError, MatButton, RouterLink, TranslocoDirective],
  template: `
    <div class="form-page" *transloco="let t">
      @if (done()) {
        <section role="status">
          <h1>{{ t('auth.confirmed') }}</h1>
          <p>{{ t('auth.confirmedText') }}</p>
        </section>
        <p>
          <a matButton="filled" routerLink="/login">{{ t('auth.signIn') }}</a>
        </p>
      } @else {
        <h1>{{ t('auth.confirmTitle') }}</h1>
        @if (token()) {
          <p>{{ t('auth.confirmIntro') }}</p>
          <app-form-error [error]="error()" />
          <p>
            <button matButton="filled" type="button" [disabled]="busy()" (click)="confirm()">
              {{ t('auth.confirm') }}
            </button>
          </p>
        } @else {
          <p>{{ t('errors.ERR020') }}</p>
        }
        @if (error() || !token()) {
          <p>
            <a class="link" routerLink="/resend-confirmation">{{ t('auth.resend') }}</a>
          </p>
        }
      }
    </div>
  `,
})
export class ConfirmEmail {
  private readonly api = inject(AuthApi);
  readonly token = input<string>();
  protected readonly busy = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<unknown>(null);

  protected async confirm(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.confirmEmail(this.token()!));
      this.done.set(true);
    } catch (failure) {
      this.error.set(failure);
    } finally {
      this.busy.set(false);
    }
  }
}
