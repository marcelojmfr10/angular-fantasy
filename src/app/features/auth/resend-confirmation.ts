import { Component, inject, input } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { LanguageStore } from '../../core/i18n/language-store';
import { EmailRequest } from './email-request';

@Component({
  selector: 'app-resend-confirmation',
  imports: [EmailRequest],
  template: `
    <app-email-request
      heading="confirmTitle"
      intro="resendIntro"
      action="resend"
      sentMessage="resent"
      [send]="send"
      [initialEmail]="email() ?? ''"
    />
  `,
})
export class ResendConfirmation {
  private readonly api = inject(AuthApi);
  private readonly language = inject(LanguageStore);
  /** `?email=` desde el login. */
  readonly email = input<string>();
  protected readonly send = (email: string) =>
    firstValueFrom(this.api.resendConfirmation(email, this.language.current()));
}
