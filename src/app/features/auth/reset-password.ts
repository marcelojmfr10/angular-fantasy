import { Component, inject, input, signal } from '@angular/core';
import { form, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { FormError } from '../../shared/forms/form-error';
import { strongPassword, submission } from '../../shared/forms/form-tools';
import { PasswordField } from '../../shared/forms/password-field';

@Component({
  selector: 'app-reset-password',
  imports: [FormError, FormRoot, MatButton, PasswordField, RouterLink, TranslocoDirective],
  template: `
    <div class="form-page" *transloco="let t">
      @if (done()) {
        <section role="status">
          <h1>{{ t('auth.resetDone') }}</h1>
          <p>{{ t('auth.resetDoneText') }}</p>
        </section>
        <p>
          <a matButton="filled" routerLink="/login">{{ t('auth.signIn') }}</a>
        </p>
      } @else {
        <h1>{{ t('auth.resetTitle') }}</h1>
        @if (token()) {
          <form [formRoot]="form">
            <app-password-field label="newPassword" [isNew]="true" [field]="form.password" />
            <app-form-error [error]="error()" />
            <button matButton="filled" type="submit" [disabled]="form().submitting()">
              {{ t('auth.reset') }}
            </button>
          </form>
        } @else {
          <p>{{ t('errors.ERR020') }}</p>
        }
        @if (error() || !token()) {
          <p>
            <a class="link" routerLink="/forgot-password">{{ t('auth.forgotTitle') }}</a>
          </p>
        }
      }
    </div>
  `,
})
export class ResetPassword {
  private readonly api = inject(AuthApi);
  readonly token = input<string>();
  protected readonly done = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly model = signal({ password: '' });
  protected readonly form = form(this.model, (path) => strongPassword(path.password), {
    submission: submission(this.error, async () => {
      await firstValueFrom(this.api.resetPassword(this.token()!, this.model().password));
      this.done.set(true);
    }),
  });
}
