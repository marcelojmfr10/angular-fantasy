import { Component, inject, signal } from '@angular/core';
import { form, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../../core/auth/auth-api';
import { AuthStore } from '../../core/auth/auth-store';
import { CountryField } from '../../shared/forms/country-field';
import { FormError } from '../../shared/forms/form-error';
import { followSource } from '../../shared/forms/follow-source';
import { requiredText, strongPassword, submission } from '../../shared/forms/form-tools';
import { PasswordField } from '../../shared/forms/password-field';
import { TextField } from '../../shared/forms/text-field';
import { Notifier } from '../../shared/notifier';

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
  private readonly notifier = inject(Notifier);
  protected readonly auth = inject(AuthStore);

  protected readonly dataError = signal<unknown>(null);
  protected readonly data = followSource(() => {
    const user = this.auth.user();
    return {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      phone: user?.phone ?? '',
      countryId: user?.countryId ?? null,
    };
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
        this.data.update((data) => ({
          ...data,
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          phone: data.phone.trim(),
        }));
        const { firstName, lastName, phone, countryId } = this.data();
        const user = await firstValueFrom(
          this.api.updateProfile({
            firstName,
            lastName,
            phone: phone || null,
            countryId: countryId!,
          }),
        );
        this.auth.setUser(user);
        this.notifier.show('common.saved');
      }),
    },
  );

  constructor() {
    // El usuario guardado puede ser de hace días: traer el actual antes de que lo edite.
    void this.auth.refresh();
  }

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
        this.notifier.show('profile.passwordChanged');
      }),
    },
  );
}
