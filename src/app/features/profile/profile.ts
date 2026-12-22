import { Component, inject, signal } from '@angular/core';
import { form, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { AuthStore } from '../../core/auth/auth-store';
import { CountryField } from '../../shared/forms/country-field';
import { FormError } from '../../shared/forms/form-error';
import { requiredText, strongPassword, submission } from '../../shared/forms/form-tools';
import { PasswordField } from '../../shared/forms/password-field';
import { TextField } from '../../shared/forms/text-field';

const NO_PASSWORDS = { current: '', next: '' };

@Component({
  selector: 'app-profile',
  imports: [
    CountryField,
    FormError,
    FormRoot,
    MatButton,
    PasswordField,
    TextField,
    TranslocoDirective,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile {
  private readonly api = inject(AuthApi);
  private readonly snackBar = inject(MatSnackBar);
  private readonly transloco = inject(TranslocoService);
  protected readonly auth = inject(AuthStore);

  private readonly user = this.auth.user();
  protected readonly dataError = signal<unknown>(null);
  protected readonly data = signal({
    firstName: this.user?.firstName ?? '',
    lastName: this.user?.lastName ?? '',
    phone: this.user?.phone ?? '',
    countryId: this.user?.countryId ?? null,
  });
  protected readonly dataForm = form(
    this.data,
    (path) => {
      requiredText(path.firstName, 50);
      requiredText(path.lastName, 50);
      maxLength(path.phone, 30);
      required(path.countryId);
    },
    {
      submission: submission(this.dataError, async () => {
        const { firstName, lastName, phone, countryId } = this.data();
        const user = await firstValueFrom(
          this.api.updateProfile({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            phone: phone.trim() || null,
            countryId: countryId!,
          }),
        );
        this.auth.setUser(user);
        this.notify('common.saved');
      }),
    },
  );

  protected readonly passwordError = signal<unknown>(null);
  protected readonly passwords = signal(NO_PASSWORDS);
  protected readonly passwordForm = form(
    this.passwords,
    (path) => {
      required(path.current);
      strongPassword(path.next);
    },
    {
      submission: submission(this.passwordError, async () => {
        const { current, next } = this.passwords();
        await firstValueFrom(this.api.changePassword(current, next));
        this.passwordForm().reset(NO_PASSWORDS);
        this.notify('profile.passwordChanged');
      }),
    },
  );

  private notify(key: string): void {
    this.snackBar.open(this.transloco.translate(key), undefined, { duration: 4000 });
  }
}
