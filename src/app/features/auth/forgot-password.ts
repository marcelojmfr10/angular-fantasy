import { Component, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { LanguageStore } from '../../core/i18n/language-store';
import { EmailRequest } from './email-request';

@Component({
  selector: 'app-forgot-password',
  imports: [EmailRequest],
  template: `
    <app-email-request
      heading="forgotTitle"
      intro="forgotIntro"
      action="sendLink"
      sentMessage="resetSent"
      [send]="send"
    />
  `,
})
export class ForgotPassword {
  private readonly api = inject(AuthApi);
  private readonly language = inject(LanguageStore);
  protected readonly send = (email: string) =>
    firstValueFrom(this.api.forgotPassword(email, this.language.current()));
}
