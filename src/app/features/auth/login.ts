import { Component, computed, inject, input, signal } from '@angular/core';
import { form, FormRoot, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthStore } from '../../core/auth/auth-store';
import { safeReturnUrl } from '../../core/auth/guards';
import { takeInvite } from '../../core/auth/pending-invite';
import { errorCode } from '../../core/errors/error-key';
import { FormError } from '../../shared/forms/form-error';
import { emailAddress, submission } from '../../shared/forms/form-tools';
import { PasswordField } from '../../shared/forms/password-field';
import { TextField } from '../../shared/forms/text-field';

@Component({
  selector: 'app-login',
  imports: [
    FormError,
    FormRoot,
    MatButton,
    PasswordField,
    RouterLink,
    TextField,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t; prefix: 'auth'">
      <h1>{{ t('signIn') }}</h1>
      <form [formRoot]="form">
        <app-text-field label="email" type="email" autocomplete="username" [field]="form.email" />
        <app-password-field [field]="form.password" />
        <app-form-error [error]="error()" />
        @if (unconfirmed()) {
          <a
            class="link"
            routerLink="/resend-confirmation"
            [queryParams]="{ email: model().email.trim() }"
            >{{ t('resend') }}</a
          >
        }
        <button matButton="filled" type="submit" [disabled]="form().submitting()">
          {{ t('signIn') }}
        </button>
      </form>
      <p>
        <a class="link" routerLink="/forgot-password">{{ t('forgot') }}</a>
      </p>
      <p>
        {{ t('noAccount') }}
        <a class="link" routerLink="/register" queryParamsHandling="preserve">{{ t('signUp') }}</a>
      </p>
    </div>
  `,
})
export class Login {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  readonly returnUrl = input<string>();

  protected readonly error = signal<unknown>(null);
  protected readonly unconfirmed = computed(() => errorCode(this.error()) === 'ERR008');
  protected readonly model = signal({ email: '', password: '' });
  protected readonly form = form(
    this.model,
    (path) => {
      emailAddress(path.email);
      required(path.password);
    },
    {
      submission: submission(this.error, async () => {
        const { email, password } = this.model();
        await this.auth.login(email.trim(), password);
        const invite = takeInvite();
        await this.router.navigateByUrl(safeReturnUrl(this.returnUrl() ?? invite));
      }),
    },
  );
}
