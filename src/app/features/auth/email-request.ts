import { Component, input, linkedSignal, signal } from '@angular/core';
import { form, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { TranslocoDirective } from '@jsverse/transloco';
import { FormError } from '../../shared/forms/form-error';
import { emailAddress, submission } from '../../shared/forms/form-tools';
import { TextField } from '../../shared/forms/text-field';
import { MailSent } from './mail-sent';

/** Pide un correo y muestra qué se envió. Lo usan recuperar contraseña y reenviar confirmación. */
@Component({
  selector: 'app-email-request',
  imports: [FormError, FormRoot, MailSent, MatButton, TextField, TranslocoDirective],
  template: `
    <div class="form-page" *transloco="let t; prefix: 'auth'">
      @if (sentTo(); as address) {
        <app-mail-sent [message]="sentMessage()" [email]="address" />
      } @else {
        <h1>{{ t(heading()) }}</h1>
        <p>{{ t(intro()) }}</p>
        <form [formRoot]="form">
          <app-text-field label="email" type="email" autocomplete="username" [field]="form.email" />
          <app-form-error [error]="error()" />
          <button matButton="filled" type="submit" [disabled]="form().submitting()">
            {{ t(action()) }}
          </button>
        </form>
      }
    </div>
  `,
})
export class EmailRequest {
  readonly heading = input.required<string>();
  readonly intro = input.required<string>();
  readonly action = input.required<string>();
  readonly sentMessage = input.required<'resent' | 'resetSent'>();
  readonly send = input.required<(email: string) => Promise<unknown>>();
  readonly initialEmail = input('');

  protected readonly error = signal<unknown>(null);
  protected readonly sentTo = signal<string | null>(null);
  protected readonly model = linkedSignal(() => ({ email: this.initialEmail() }));
  protected readonly form = form(this.model, (path) => emailAddress(path.email), {
    submission: submission(this.error, async () => {
      const email = this.model().email.trim();
      await this.send()(email);
      this.sentTo.set(email);
    }),
  });
}
