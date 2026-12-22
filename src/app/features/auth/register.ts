import { Component, inject, signal } from '@angular/core';
import { form, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { LanguageStore } from '../../core/i18n/language-store';
import { CountryField } from '../../shared/forms/country-field';
import { FormError } from '../../shared/forms/form-error';
import {
  emailAddress,
  requiredText,
  strongPassword,
  submission,
} from '../../shared/forms/form-tools';
import { PasswordField } from '../../shared/forms/password-field';
import { TextField } from '../../shared/forms/text-field';
import { MailSent } from './mail-sent';

@Component({
  selector: 'app-register',
  imports: [
    CountryField,
    FormError,
    FormRoot,
    MailSent,
    MatButton,
    PasswordField,
    RouterLink,
    TextField,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t; prefix: 'auth'">
      @if (sentTo(); as email) {
        <app-mail-sent message="registered" [email]="email" />
      } @else {
        <h1>{{ t('signUp') }}</h1>
        <form [formRoot]="form">
          <app-text-field label="firstName" autocomplete="given-name" [field]="form.firstName" />
          <app-text-field label="lastName" autocomplete="family-name" [field]="form.lastName" />
          <app-text-field label="email" type="email" autocomplete="username" [field]="form.email" />
          <app-password-field [isNew]="true" [field]="form.password" />
          <app-country-field [field]="form.countryId" />
          <app-text-field
            label="phone"
            type="tel"
            autocomplete="tel"
            [optional]="true"
            [field]="form.phone"
          />
          <app-form-error [error]="error()" [messages]="{ ERR003: 'auth.emailTaken' }" />
          <button matButton="filled" type="submit" [disabled]="form().submitting()">
            {{ t('signUp') }}
          </button>
        </form>
        <p>
          {{ t('haveAccount') }}
          <a class="link" routerLink="/login" queryParamsHandling="preserve">{{ t('signIn') }}</a>
        </p>
      }
    </div>
  `,
})
export class Register {
  private readonly api = inject(AuthApi);
  private readonly language = inject(LanguageStore);

  protected readonly error = signal<unknown>(null);
  protected readonly sentTo = signal<string | null>(null);
  protected readonly model = signal({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    countryId: null as number | null,
  });
  protected readonly form = form(
    this.model,
    (path) => {
      requiredText(path.firstName, 50);
      requiredText(path.lastName, 50);
      emailAddress(path.email);
      strongPassword(path.password);
      maxLength(path.phone, 30);
      required(path.countryId);
    },
    {
      submission: submission(this.error, async () => {
        const { phone, countryId, ...data } = this.model();
        const email = data.email.trim();
        await firstValueFrom(
          this.api.register({
            ...data,
            email,
            countryId: countryId!,
            language: this.language.current(),
            ...(phone.trim() ? { phone: phone.trim() } : {}),
          }),
        );
        this.sentTo.set(email);
      }),
    },
  );
}
