import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  selector: 'app-mail-sent',
  imports: [RouterLink, TranslocoDirective],
  template: `
    <section role="status" *transloco="let t; prefix: 'auth'">
      <h1>{{ t('checkMail') }}</h1>
      <p>{{ t(message(), { email: email() }) }}</p>
      <p class="hint">{{ t('spam') }}</p>
      <p>
        <a class="link" routerLink="/login">{{ t('signIn') }}</a>
      </p>
    </section>
  `,
})
export class MailSent {
  /** Clave dentro de `auth`. */
  readonly message = input.required<'registered' | 'resent' | 'resetSent'>();
  readonly email = input.required<string>();
}
